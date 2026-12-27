"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { RecentlyViewed } from "./recently-viewed";
import { RecommendedProducts } from "@/app/components/recommended-products";
import { ShareButtons } from "./share-buttons";
import { StarRating, reviewWasEdited } from "@/app/components/star-rating";
import { SizeGuideModal } from "@/app/components/size-guide-modal";
import { NotifyMeForm } from "@/app/components/notify-me-form";
import { CompleteTheLook } from "@/app/components/complete-the-look";
import { DisplayPrice } from "@/app/components/display-price";
import { FitPredictorModal } from "@/app/components/fit-predictor-modal";
import { FitMeter } from "@/app/components/fit-meter";
import { StyledByYou } from "@/app/components/styled-by-you";
import { hapticAddToBag } from "@/lib/haptic";
import { PageSkeleton } from "@/app/components/skeleton";
import { trackFunnel } from "@/lib/funnel";
import { lowStockLabel } from "@/lib/low-stock";
import { supabase } from "@/lib/supabase";
import { isUuid } from "@/lib/ids";
import { toUserFacingError } from "@/lib/user-facing-error";
import {
  loadCatalogProduct,
  stockForSize,
  isSizeAvailable,
  type CatalogProduct,
} from "@/lib/catalog";
import { rememberRecentlyViewed } from "@/lib/recently-viewed";
import {
  clothingSizes,
  formatPriceGhs,
  isClothingSize,
  saveShoppingBag,
  useShoppingBag,
  type BagItem,
} from "@/lib/shopping-bag";

type Product = CatalogProduct;

type ProductReview = {
  id: string;
  user_id: string;
  display_name: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
  photo_url?: string | null;
  verified_purchase?: boolean | null;
};

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#eef6f9] text-[#0c2430]">
          <PageSkeleton label="Loading product" />
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}

function ProductDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImageUrl, setSelectedImageUrl] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [notice, setNotice] = useState("");
  const { items: bagItems } = useShoppingBag();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewUserId, setReviewUserId] = useState<string | null>(null);
  const [canReviewProduct, setCanReviewProduct] = useState(false);
  const [reviewEligibilityError, setReviewEligibilityError] = useState("");
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewLoading, setReviewLoading] = useState(true);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");
  const [wishlistSaved, setWishlistSaved] = useState(false);
  const [wishlistSaving, setWishlistSaving] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [mediaMode, setMediaMode] = useState<"gallery" | "video" | "spin">("gallery");
  const [reviewPhoto, setReviewPhoto] = useState<File | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const deliveryEstimate = "1–2 business days in Accra, 3–7 business days in other Ghana regions";

  useEffect(() => {
    let cancelled = false;

    async function loadProduct() {
      if (!isUuid(id)) {
        if (cancelled) return;
        setProduct(null);
        setError("");
        setReviews([]);
        setReviewLoading(false);
        setLoading(false);
        return;
      }

      const { product: data, error: productError } = await loadCatalogProduct(id);
      if (data) {
        rememberRecentlyViewed(id);
        void trackFunnel("product_view", { productId: id });
      }

      const [
        {
          data: { user },
        },
        { data: reviewData, error: reviewsError },
        { data: wishlistData },
      ] = await Promise.all([
        supabase.auth.getUser(),
        supabase
          .from("product_reviews")
          .select("id, user_id, display_name, rating, comment, created_at, updated_at, photo_url, verified_purchase")
          .eq("product_id", id)
          .order("created_at", { ascending: false }),
        supabase.auth.getUser().then(async ({ data: { user: wishlistUser } }) =>
          wishlistUser
            ? supabase
                .from("wishlist_items")
                .select("id")
                .eq("user_id", wishlistUser.id)
                .eq("product_id", id)
                .maybeSingle()
            : { data: null, error: null }
        ),
      ]);

      if (cancelled) return;

      let canReview = false;
      let eligibilityError = "";
      if (user) {
        const { data: eligible, error: eligibilityQueryError } =
          await supabase.rpc("has_paid_product_order", {
            p_product_id: id,
          });
        canReview = Boolean(eligible);
        eligibilityError = eligibilityQueryError
          ? toUserFacingError(
              eligibilityQueryError,
              "Could not confirm whether you can review this product."
            )
          : "";
      }

      if (cancelled) return;

      if (productError) {
        if (/invalid input syntax for type uuid/i.test(productError.message)) {
          setProduct(null);
          setError("");
        } else {
          setError(
            toUserFacingError(
              productError,
              "Could not load this product. Please try again."
            )
          );
        }
      } else {
        setProduct(data);
        setSelectedImageUrl("");
      }

      if (reviewsError) {
        const fallbackReviews = await supabase
          .from("product_reviews")
          .select("id, user_id, display_name, rating, comment, created_at, updated_at")
          .eq("product_id", id)
          .order("created_at", { ascending: false });
        if (fallbackReviews.error) {
          setReviewError(
            toUserFacingError(reviewsError, "Could not load reviews. Please try again.")
          );
        } else {
          const loadedReviews = (fallbackReviews.data ?? []) as ProductReview[];
          setReviews(loadedReviews);
          const existingReview = loadedReviews.find(
            (review) => review.user_id === user?.id
          );
          if (existingReview) {
            setReviewRating(existingReview.rating);
            setReviewComment(existingReview.comment);
          }
        }
      } else {
        const loadedReviews = (reviewData ?? []) as ProductReview[];
        setReviews(loadedReviews);
        const existingReview = loadedReviews.find(
          (review) => review.user_id === user?.id
        );
        if (existingReview) {
          setReviewRating(existingReview.rating);
          setReviewComment(existingReview.comment);
        }
      }

      setReviewUserId(user?.id ?? null);
      setCanReviewProduct(canReview);
      setReviewEligibilityError(eligibilityError);
      setWishlistSaved(Boolean(wishlistData));
      setReviewLoading(false);
      setLoading(false);
    }

    void loadProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewError("");
    setReviewNotice("");

    if (!reviewUserId) {
      setReviewError("Sign in to leave a review.");
      return;
    }

    const comment = reviewComment.trim();
    if (reviewRating < 1 || reviewRating > 5) {
      setReviewError("Choose a rating from 1 to 5 stars.");
      return;
    }
    if (comment.length < 1) {
      setReviewError("Write a comment before publishing your review.");
      return;
    }
    if (comment.length > 1000) {
      setReviewError("Write a comment of up to 1,000 characters.");
      return;
    }

    setReviewSaving(true);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user || user.id !== reviewUserId) {
      setReviewError("Your sign-in expired. Sign in again to post your review.");
      setReviewSaving(false);
      return;
    }

    const displayName =
      (typeof user.user_metadata?.name === "string" &&
        user.user_metadata.name.trim()) ||
      "Customer";

    const alreadyHadReview = reviews.some((review) => review.user_id === user.id);
    let photoUrl: string | null = null;
    if (reviewPhoto) {
      const path = `${user.id}/${id}-${Date.now()}-${reviewPhoto.name}`;
      const uploaded = await supabase.storage
        .from("review-photos")
        .upload(path, reviewPhoto, { upsert: true });
      if (!uploaded.error) {
        photoUrl = supabase.storage.from("review-photos").getPublicUrl(path).data.publicUrl;
      }
    }
    const payload = {
      product_id: id,
      user_id: user.id,
      display_name: displayName,
      rating: reviewRating,
      comment,
      verified_purchase: true,
      ...(photoUrl ? { photo_url: photoUrl } : {}),
      ...(alreadyHadReview ? { updated_at: new Date().toISOString() } : {}),
    };
    let saveResult = await supabase
      .from("product_reviews")
      .upsert(payload, { onConflict: "product_id,user_id" })
      .select("id, user_id, display_name, rating, comment, created_at, updated_at, photo_url, verified_purchase")
      .single();
    if (saveResult.error && /photo_url|verified_purchase/i.test(saveResult.error.message)) {
      saveResult = await supabase
        .from("product_reviews")
        .upsert(
          {
            product_id: id,
            user_id: user.id,
            display_name: displayName,
            rating: reviewRating,
            comment,
            ...(alreadyHadReview ? { updated_at: new Date().toISOString() } : {}),
          },
          { onConflict: "product_id,user_id" }
        )
        .select("id, user_id, display_name, rating, comment, created_at, updated_at")
        .single();
    }
    const { data, error: saveError } = saveResult;

    if (saveError) {
      setReviewError(
        toUserFacingError(saveError, "Could not publish your review. Please try again.")
      );
    } else {
      const savedReview = data as ProductReview;
      setReviews((current) => [
        savedReview,
        ...current.filter((review) => review.user_id !== user.id),
      ]);
      setReviewNotice(
        alreadyHadReview ? "Your review is updated." : "Your review is published."
      );
    }

    setReviewSaving(false);
  }

  function addToBag() {
    if (!product || !isClothingSize(selectedSize)) return;

    const priceNum = Number(product.price);
    const item: BagItem = {
      productId: product.id,
      name: product.name,
      category: product.category ?? undefined,
      priceValue: priceNum,
      price: formatPriceGhs(priceNum),
      image: product.image_url ?? undefined,
      size: selectedSize,
    };

    if (product.members_only && !reviewUserId) {
      setNotice("Sign in to unlock this secret colourway.");
      return;
    }
    hapticAddToBag();
    saveShoppingBag([...bagItems, item]);
    setNotice(`${product.name}, size ${selectedSize}, added to your bag.`);
    void trackFunnel("add_to_cart", { productId: product.id });
  }

  function buyNow() {
    addToBag();
    if (product && isClothingSize(selectedSize)) router.push("/checkout");
  }

  async function toggleWishlist() {
    if (!product) return;

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      router.push("/account");
      return;
    }

    setWishlistSaving(true);

    if (wishlistSaved) {
      const { error } = await supabase
        .from("wishlist_items")
        .delete()
        .eq("user_id", user.id)
        .eq("product_id", product.id);

      if (!error) setWishlistSaved(false);
    } else {
      const { error } = await supabase
        .from("wishlist_items")
        .insert({ user_id: user.id, product_id: product.id });

      if (!error) setWishlistSaved(true);
    }

    setWishlistSaving(false);
  }

  const galleryImages = product
    ? Array.from(
        new Set(
          [...(product.image_urls ?? []), product.image_url]
            .filter((image): image is string => Boolean(image?.trim()))
            .map((image) => image.trim())
        )
      )
    : [];
  const activeImage =
    galleryImages.find((image) => image === selectedImageUrl) ??
    galleryImages[0];

  return (
    <>
      <StorefrontHeader />
      <main className="min-h-screen bg-[#eef6f9] pb-44 text-[#0c2430] md:pb-0">
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
        <Link
          href="/collection"
          className="text-sm underline decoration-[#b6a58d] underline-offset-4"
        >
          Back to the collection
        </Link>

        {loading ? (
          <p className="mt-10 text-sm text-stone-600">Loading product...</p>
        ) : error ? (
          <p className="mt-8 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : !product ? (
          <section className="mt-10 rounded-2xl bg-white p-8">
            <h1 className="font-serif text-3xl">Product not found</h1>
            <p className="mt-3 text-sm text-stone-600">
              This item may have been removed or is no longer available.
            </p>
          </section>
        ) : (
          <section className="mt-8 grid gap-10 md:grid-cols-2 md:items-start md:gap-16">
            <div className="md:sticky md:top-24">
              <div className="mb-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => setMediaMode("gallery")} className={`rounded-full px-3 py-1 text-xs ${mediaMode === "gallery" ? "bg-[#062033] text-white" : "bg-white"}`}>Photos</button>
                {product.video_url ? (
                  <button type="button" onClick={() => setMediaMode("video")} className={`rounded-full px-3 py-1 text-xs ${mediaMode === "video" ? "bg-[#062033] text-white" : "bg-white"}`}>Video</button>
                ) : null}
                {product.view_360_url ? (
                  <button type="button" onClick={() => setMediaMode("spin")} className={`rounded-full px-3 py-1 text-xs ${mediaMode === "spin" ? "bg-[#062033] text-white" : "bg-white"}`}>360° view</button>
                ) : null}
              </div>
              <div
                className="overflow-hidden rounded-[1.75rem] bg-[#d7eef4] ring-1 ring-black/5"
                onTouchStart={(event) => setTouchStartX(event.changedTouches[0]?.clientX ?? null)}
                onTouchEnd={(event) => {
                  if (touchStartX == null) return;
                  const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
                  if (Math.abs(delta) < 40 || galleryImages.length < 2) return;
                  const current = galleryImages.indexOf(activeImage);
                  const next = delta < 0
                    ? galleryImages[(current + 1) % galleryImages.length]
                    : galleryImages[(current - 1 + galleryImages.length) % galleryImages.length];
                  setSelectedImageUrl(next);
                }}
              >
                {mediaMode === "video" && product.video_url ? (
                  <video src={product.video_url} controls className="aspect-[4/5] w-full object-cover" />
                ) : mediaMode === "spin" && product.view_360_url ? (
                  <iframe title={`${product.name} 360 view`} src={product.view_360_url} className="aspect-[4/5] w-full" />
                ) : activeImage ? (
                  <button type="button" onClick={() => setZoomed((value) => !value)} className="block w-full">
                    <img
                      src={activeImage}
                      alt={product.name}
                      className={`aspect-[4/5] w-full object-cover transition duration-300 ${zoomed ? "scale-150 cursor-zoom-out" : "cursor-zoom-in hover:scale-105"}`}
                    />
                  </button>
                ) : (
                  <div className="flex aspect-[4/5] items-center justify-center text-sm text-stone-500">
                    Image coming soon
                  </div>
                )}
              </div>
              {galleryImages.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  {galleryImages.map((image, index) => (
                    <button
                      key={image}
                      type="button"
                      onClick={() => setSelectedImageUrl(image)}
                      aria-label={`Show product photo ${index + 1}`}
                      aria-pressed={activeImage === image}
                      className={`shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        activeImage === image
                          ? "border-[#0d6e8a]"
                          : "border-transparent opacity-80 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={image}
                        alt=""
                        className="h-16 w-16 object-cover sm:h-20 sm:w-20"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="py-2 md:py-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">
                {product.category}
              </p>
              <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">
                {product.name}
              </h1>
              {product.members_only && (
                <p className="mt-3 inline-flex rounded-full bg-[#072a4a] px-3 py-1 text-xs text-white">
                  {reviewUserId ? "Member secret colourway unlocked" : "Sign in to unlock"}
                </p>
              )}
              <p className="mt-5 text-lg">
                <DisplayPrice amount={Number(product.price)} />
              </p>
              <a
                href="#reviews"
                className="mt-3 inline-flex items-center gap-2 text-sm underline underline-offset-4"
              >
                <span aria-label="Average rating">
                  {reviews.length
                    ? `${(
                        reviews.reduce((sum, review) => sum + review.rating, 0) /
                        reviews.length
                      ).toFixed(1)} out of 5`
                    : "No ratings yet"}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
                </span>
              </a>
              <div className="mt-6 border-y border-[#0d6e8a]/10 py-6 text-sm leading-7 text-[#4d6a78]">
                {product.description?.trim() || (
                  <p>
                    A thoughtfully made piece designed for comfort, personal
                    style, and everyday wear.
                  </p>
                )}
                <dl className="mt-4 grid gap-2 text-sm">
                  {product.fabric && <div><dt className="font-medium text-[#062033]">Fabric</dt><dd>{product.fabric}</dd></div>}
                  {product.material && <div><dt className="font-medium text-[#062033]">Material</dt><dd>{product.material}</dd></div>}
                  {product.care_instructions && <div><dt className="font-medium text-[#062033]">Care</dt><dd>{product.care_instructions}</dd></div>}
                  {product.specs && <div><dt className="font-medium text-[#062033]">Specs</dt><dd>{product.specs}</dd></div>}
                  {(product.model_height || product.model_size) && (
                    <div>
                      <dt className="font-medium text-[#062033]">Model</dt>
                      <dd>
                        {[product.model_height && `Height ${product.model_height}`, product.model_size && `wears ${product.model_size}`]
                          .filter(Boolean)
                          .join(" · ")}
                      </dd>
                    </div>
                  )}
                </dl>
                <p className="mt-4 text-sm text-[#0d6e8a]">
                  Estimated delivery: {deliveryEstimate}
                </p>
                <FitMeter productId={product.id} />
              </div>

              <div className="mt-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium text-neutral-900">
                    Choose your size
                  </p>
                  <div className="flex items-center gap-3">
                    <FitPredictorModal onPick={(size) => setSelectedSize(size)} />
                    <SizeGuideModal />
                  </div>
                </div>
                <div
                  role="group"
                  aria-label={`Choose a size for ${product.name}`}
                  className="mt-3 flex flex-wrap gap-2"
                >
                  {clothingSizes.map((size) => {
                    const active = selectedSize === size;
                    const available = isSizeAvailable(product, size);
                    const stock = stockForSize(product, size);
                    return (
                      <button
                        key={size}
                        type="button"
                        aria-pressed={active}
                        disabled={!available}
                        onClick={() => {
                          setSelectedSize(size);
                          setNotice("");
                        }}
                        className={`min-w-[3.25rem] rounded-full px-4 py-2.5 text-sm font-medium transition ${
                          active
                            ? "bg-[#062033] text-white"
                            : "border border-[#0c2430]/20 bg-white text-[#0c2430] hover:bg-[#d7eef4]"
                        }`}
                      >
                        {size}
                        {stock !== null ? ` · ${stock} left` : ""}
                        {lowStockLabel(product, size) ? " · low" : ""}
                      </button>
                    );
                  })}
                </div>
                {!isClothingSize(selectedSize) && (
                  <p className="mt-2 text-xs text-[#0d6e8a]">
                    Select a size to continue
                  </p>
                )}
                {isClothingSize(selectedSize) && (
                  <p className="mt-2 text-xs text-[#4d6a78]">
                    {(() => {
                      const stock = stockForSize(product, selectedSize);
                      if (stock === null) return "Availability confirmed at checkout.";
                      if (stock <= 0) return "This size is currently sold out.";
                      return `${stock} left in size ${selectedSize}.`;
                    })()}
                  </p>
                )}
              </div>

              {/* Desktop / tablet actions */}
              <div className="mt-5 hidden space-y-3 md:block">
                <button
                  type="button"
                  onClick={addToBag}
                  disabled={!isClothingSize(selectedSize)}
                  className="w-full rounded-full bg-[#0d6e8a] px-6 py-3.5 text-sm font-medium text-white transition hover:bg-[#0a3a52] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add to bag — <DisplayPrice amount={Number(product.price)} />
                </button>

                <button
                  type="button"
                  onClick={() => void toggleWishlist()}
                  disabled={wishlistSaving}
                  className="w-full rounded-full border border-[#0c2430]/25 px-6 py-3.5 text-sm transition hover:bg-white disabled:opacity-60"
                >
                  {wishlistSaving
                    ? "Saving..."
                    : wishlistSaved
                      ? "Remove from wishlist"
                      : "Save to wishlist"}
                </button>
              </div>

              {notice && (
                <p role="status" className="mt-4 text-sm text-[#0d6e8a]">
                  {notice}{" "}
                  <Link href="/bag" className="underline underline-offset-4">
                    View bag
                  </Link>
                </p>
              )}

              {(clothingSizes.every((size) => !isSizeAvailable(product, size)) ||
                (isClothingSize(selectedSize) && !isSizeAvailable(product, selectedSize))) && (
                <NotifyMeForm productId={product.id} size={selectedSize || undefined} />
              )}

              <ShareButtons />

              <p className="mt-6 text-xs leading-5 text-stone-500">
                Need a custom fit or have a question?{" "}
                <a
                  href="mailto:skifx33@gmail.com"
                  className="underline underline-offset-4"
                >
                  Get in touch
                </a>
                .
              </p>
            </div>
          </section>
        )}

        {/* Sticky mobile purchase bar */}
        {!loading && product && (
          <div
            data-sticky-purchase
            className="fixed inset-x-0 bottom-0 z-30 border-t border-black/10 bg-[#eef6f9]/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
          >
            <div className="mx-auto flex max-w-6xl items-center gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-neutral-950">
                  {product.name}
                </p>
                <p className="text-xs text-stone-600">
                  <DisplayPrice amount={Number(product.price)} />
                  {isClothingSize(selectedSize)
                    ? ` · Size ${selectedSize}`
                    : " · Select size"}
                </p>
              </div>
              <button
                type="button"
                onClick={addToBag}
                disabled={!isClothingSize(selectedSize)}
                className="shrink-0 rounded-full bg-[#0d6e8a] px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                Add to bag
              </button>
              <button
                type="button"
                onClick={buyNow}
                disabled={!isClothingSize(selectedSize)}
                className="shrink-0 rounded-full bg-[#062033] px-4 py-3 text-sm font-medium text-white disabled:opacity-50"
              >
                Buy now
              </button>
            </div>
          </div>
        )}

        {!loading && product && <CompleteTheLook product={product} />}

        {!loading && product && (
          <section
            id="reviews"
            className="mt-16 border-t border-[#0c2430]/10 pt-10"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#0d6e8a]">
                  Customer feedback
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl">
                  Ratings & reviews
                </h2>
              </div>
              {reviews.length > 0 && (
                <p className="font-serif text-2xl">
                  {(
                    reviews.reduce((sum, review) => sum + review.rating, 0) /
                    reviews.length
                  ).toFixed(1)}
                  <span className="ml-2 text-amber-600" aria-label="stars">
                    ★
                  </span>
                  <span className="ml-2 text-sm text-stone-500">
                    ({reviews.length})
                  </span>
                </p>
              )}
            </div>

            <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.7fr)]">
              <div className="space-y-4">
                {reviewLoading ? (
                  <p className="text-sm text-stone-600">Loading reviews...</p>
                ) : reviewError && reviews.length === 0 ? (
                  <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    {reviewError}
                  </p>
                ) : reviews.length === 0 ? (
                  <p className="rounded-2xl bg-white p-6 text-sm text-stone-600">
                    No reviews yet. Be the first to share what you think.
                  </p>
                ) : (
                  reviews.map((review) => (
                    <article
                      key={review.id}
                      className="rounded-2xl bg-white p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-medium">{review.display_name}</h3>
                        <StarRating rating={review.rating} />
                      </div>
                      {review.verified_purchase !== false && (
                        <p className="mt-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0f6b5c]">
                          Verified purchase
                        </p>
                      )}
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#625b50]">
                        {review.comment}
                      </p>
                      {review.photo_url ? (
                        <img src={review.photo_url} alt="" className="mt-3 h-28 w-28 rounded-xl object-cover" />
                      ) : null}
                      <p className="mt-3 text-xs text-stone-500">
                        {new Date(review.updated_at).toLocaleDateString()}
                        {reviewWasEdited(review.created_at, review.updated_at)
                          ? " · Edited"
                          : ""}
                      </p>
                    </article>
                  ))
                )}
              </div>

              <div className="h-fit rounded-2xl bg-white p-6">
                <h3 className="font-serif text-2xl">
                  {reviews.some((review) => review.user_id === reviewUserId)
                    ? "Edit your review"
                    : "Write a review"}
                </h3>

                {reviewUserId && canReviewProduct ? (
                  <form
                    onSubmit={submitReview}
                    className="mt-5 space-y-4"
                    noValidate
                  >
                    <fieldset>
                      <legend className="text-sm">Your rating</legend>
                      <div className="mt-2 flex gap-2">
                        {[1, 2, 3, 4, 5].map((rating) => (
                          <button
                            key={rating}
                            type="button"
                            onClick={() => setReviewRating(rating)}
                            className={`text-3xl ${
                              rating <= reviewRating
                                ? "text-amber-500"
                                : "text-stone-300"
                            }`}
                            aria-label={`${rating} star${rating === 1 ? "" : "s"}`}
                            aria-pressed={reviewRating === rating}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                    </fieldset>
                    <label className="block text-sm">
                      Photo (optional)
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(event) => setReviewPhoto(event.target.files?.[0] ?? null)}
                        className="mt-2 block w-full text-xs"
                      />
                    </label>
                    <label className="block text-sm">
                      Comment
                      <textarea
                        value={reviewComment}
                        onChange={(event) =>
                          setReviewComment(event.target.value)
                        }
                        maxLength={1000}
                        rows={5}
                        className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                        placeholder="Share your experience with this item"
                      />
                      <span className="mt-1 block text-right text-xs text-stone-500">
                        {reviewComment.length}/1000
                      </span>
                    </label>

                    {reviewError && (
                      <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                        {reviewError}
                      </p>
                    )}
                    {reviewNotice && (
                      <p role="status" className="text-sm text-green-700">
                        {reviewNotice}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={reviewSaving}
                      className="w-full rounded-full bg-[#0d6e8a] px-5 py-3 text-sm text-white disabled:opacity-60"
                    >
                      {reviewSaving
                        ? reviews.some((review) => review.user_id === reviewUserId)
                          ? "Updating..."
                          : "Publishing..."
                        : reviews.some((review) => review.user_id === reviewUserId)
                          ? "Update review"
                          : "Publish review"}
                    </button>
                    <p className="text-xs text-stone-500">
                      Reviews are published immediately. You can edit your
                      review later.
                    </p>
                  </form>
                ) : reviewUserId ? (
                  <p className="mt-4 text-sm leading-6 text-stone-600">
                    {reviewEligibilityError
                      ? `Could not confirm your purchase: ${reviewEligibilityError}`
                      : "Only customers with a paid order for this product can leave a review."}
                  </p>
                ) : (
                  <div className="mt-4">
                    <p className="text-sm leading-6 text-stone-600">
                      Sign in to rate this product and leave a comment.
                    </p>
                    <Link
                      href="/account"
                      className="mt-4 inline-block rounded-full bg-[#0d6e8a] px-5 py-3 text-sm text-white"
                    >
                      Sign in
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </div>
      {!loading && product && <StyledByYou productId={product.id} />}
      {!loading && product && (
        <div className="mx-auto max-w-6xl px-4">
          <button
            type="button"
            className="rounded-full border px-4 py-2 text-sm"
            onClick={() => {
              void supabase.auth.getUser().then(async ({ data: { user } }) => {
                if (!user) {
                  setNotice("Sign in to create a group-buy link.");
                  return;
                }
                const token = crypto.randomUUID().slice(0, 10);
                const { error } = await supabase.from("group_buys").insert({
                  token,
                  creator_id: user.id,
                  title: `${product.name} group order`,
                  product_id: product.id,
                  product_name: product.name,
                  unit_price: Number(product.price),
                });
                if (error) {
                  setNotice("Could not create a group-buy link yet.");
                  return;
                }
                const url = `${window.location.origin}/group-buy/${token}`;
                await navigator.clipboard.writeText(url);
                setNotice(`Group-buy link copied: ${url}`);
              });
            }}
          >
            Create group-buy link
          </button>
        </div>
      )}
      {!loading && product && <RecommendedProducts title="You May Also Like" excludeId={product.id} />}
      {!loading && product && <RecentlyViewed />}
      </main>
      <StorefrontFooter />
    </>
  );
}
