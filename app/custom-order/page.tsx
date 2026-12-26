"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { accountHref } from "@/lib/safe-path";

const whatsappNumber =
  process.env.NEXT_PUBLIC_CUSTOM_ORDER_WHATSAPP || "233533611142";

type UserSummary = {
  id: string;
  email?: string;
};

export default function CustomOrderPage() {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [artwork, setArtwork] = useState<File | null>(null);
  const [artworkUrl, setArtworkUrl] = useState("");
  const [placement, setPlacement] = useState("Front - centered");
  const [printText, setPrintText] = useState("");
  const [printSize, setPrintSize] = useState("Medium");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const artworkUrlRef = useRef("");
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      const {
        data: { user: signedInUser },
      } = await supabase.auth.getUser();

      if (!active) return;
      setUser(
        signedInUser
          ? { id: signedInUser.id, email: signedInUser.email }
          : null
      );
      setLoadingUser(false);
    }

    void loadUser();

    return () => {
      active = false;
      if (artworkUrlRef.current) URL.revokeObjectURL(artworkUrlRef.current);
    };
  }, []);

  function chooseArtwork(file: File | undefined) {
    setError("");
    setSuccess("");
    setWhatsappUrl("");

    if (!file) {
      setArtwork(null);
      setArtworkUrl("");
      return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Upload a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("Artwork must be 10 MB or smaller.");
      return;
    }

    if (artworkUrlRef.current) URL.revokeObjectURL(artworkUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    artworkUrlRef.current = nextUrl;
    setArtwork(file);
    setArtworkUrl(nextUrl);
  }

  async function createPreview(): Promise<Blob | null> {
    if (!artwork) return null;

    const bitmap = await createImageBitmap(artwork);
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1100;
    const context = canvas.getContext("2d");
    if (!context) return null;

    context.fillStyle = "#eee8dd";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#343d30";
    context.beginPath();
    context.moveTo(250, 120);
    context.lineTo(650, 120);
    context.lineTo(760, 260);
    context.lineTo(650, 360);
    context.lineTo(650, 990);
    context.lineTo(250, 990);
    context.lineTo(250, 360);
    context.lineTo(140, 260);
    context.closePath();
    context.fill();

    const printScale =
      printSize === "Small" ? 0.16 : printSize === "Large" ? 0.28 : 0.22;
    const maxWidth = canvas.width * printScale * 2.5;
    const maxHeight = canvas.height * printScale * 2.5;
    const scale = Math.min(
      maxWidth / bitmap.width,
      maxHeight / bitmap.height,
      1
    );
    const imageWidth = bitmap.width * scale;
    const imageHeight = bitmap.height * scale;

    let x = (canvas.width - imageWidth) / 2;
    let y = canvas.height * 0.44 - imageHeight / 2;

    if (placement.includes("Left")) x = canvas.width * 0.28 - imageWidth / 2;
    if (placement.includes("Right")) x = canvas.width * 0.72 - imageWidth / 2;
    if (placement.includes("Back")) y = canvas.height * 0.38 - imageHeight / 2;

    context.drawImage(bitmap, x, y, imageWidth, imageHeight);

    if (printText.trim()) {
      context.fillStyle = "#ffffff";
      context.strokeStyle = "#343d30";
      context.lineWidth = 8;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = "700 48px Arial";
      context.strokeText(printText.trim(), canvas.width / 2, y + imageHeight + 80);
      context.fillText(printText.trim(), canvas.width / 2, y + imageHeight + 80);
    }

    bitmap.close();
    return await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png")
    );
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setWhatsappUrl("");

    if (!user) {
      setError("Sign in before submitting a custom order.");
      return;
    }

    if (!artwork) {
      setError("Upload artwork for your custom print.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const customerName = String(formData.get("customerName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const email = String(formData.get("email") || "").trim();
    const garmentType = String(formData.get("garmentType") || "").trim();

    if (!customerName || !phone || !garmentType) {
      setError("Complete your name, phone number, and garment type.");
      return;
    }

    setSubmitting(true);

    const uploadedPaths: string[] = [];
    try {
      const orderId = crypto.randomUUID();
      const artworkExtension =
        artwork.type === "image/jpeg"
          ? "jpg"
          : artwork.type === "image/webp"
            ? "webp"
            : "png";
      const artworkPath = `${user.id}/${orderId}/artwork.${artworkExtension}`;
      const preview = await createPreview();

      const artworkUpload = await supabase.storage
        .from("custom-orders")
        .upload(artworkPath, artwork, {
          contentType: artwork.type,
          upsert: false,
        });

      if (artworkUpload.error) throw artworkUpload.error;
      uploadedPaths.push(artworkUpload.data.path);

      let previewPath: string | null = null;
      if (preview) {
        previewPath = `${user.id}/${orderId}/preview.png`;
        const previewUpload = await supabase.storage
          .from("custom-orders")
          .upload(previewPath, preview, {
            contentType: "image/png",
            upsert: false,
          });

        if (previewUpload.error) throw previewUpload.error;
        uploadedPaths.push(previewUpload.data.path);
      }

      const { error: insertError } = await supabase
        .from("custom_orders")
        .insert({
          id: orderId,
          user_id: user.id,
          customer_name: customerName,
          phone,
          email: email || user.email || null,
          garment_type: garmentType,
          print_placement: placement,
          print_text: printText.trim() || null,
          print_size: printSize,
          artwork_path: artworkUpload.data.path,
          preview_path: previewPath,
        });

      if (insertError) throw insertError;
      uploadedPaths.length = 0;

      const message = [
        "Hello MARS & CO., I submitted a custom order.",
        `Name: ${customerName}`,
        `Phone: ${phone}`,
        `Garment: ${garmentType}`,
        `Placement: ${placement}`,
        `Print size: ${printSize}`,
        printText.trim() ? `Text: ${printText.trim()}` : null,
        `Order reference: ${orderId}`,
      ]
        .filter(Boolean)
        .join("\n");

      setSuccess("Your custom order was submitted.");
      setWhatsappUrl(
        `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`
      );
      form.reset();
      formRef.current?.reset();
      if (fileInputRef.current) fileInputRef.current.value = "";
      if (artworkUrlRef.current) {
        URL.revokeObjectURL(artworkUrlRef.current);
        artworkUrlRef.current = "";
      }
      setArtwork(null);
      setArtworkUrl("");
      setPrintText("");
      setPlacement("Front - centered");
      setPrintSize("Medium");
    } catch (caughtError) {
      const submissionError =
        caughtError instanceof Error
          ? caughtError.message
          : "Could not submit your custom order.";

      if (uploadedPaths.length > 0) {
        try {
          const { error: cleanupError } = await supabase.storage
            .from("custom-orders")
            .remove(uploadedPaths);

          if (cleanupError) {
            console.error("Could not remove failed custom-order uploads:", cleanupError);
            setError(
              `${submissionError} Uploaded artwork could not be cleaned up; please contact the store.`
            );
            return;
          }
        } catch (cleanupError) {
          console.error("Could not remove failed custom-order uploads:", cleanupError);
          setError(
            `${submissionError} Uploaded artwork could not be cleaned up; please contact the store.`
          );
          return;
        }
      }

      setError(submissionError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen bg-[#f7f3eb] px-4 py-8 text-[#29251f] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="mt-2 grid gap-8 lg:grid-cols-[1fr_420px]">
          <section className="rounded-3xl bg-white p-6 sm:p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
              Made for you
            </p>
            <h1 className="mt-2 font-serif text-4xl sm:text-5xl">
              Create a custom print
            </h1>

            {loadingUser ? (
              <p className="mt-8 text-sm text-stone-600">Loading your account...</p>
            ) : !user ? (
              <div className="mt-8 space-y-5">
                <div className="rounded-2xl bg-[#eee8dd] p-6">
                  <p className="text-sm leading-6">
                    Sign in so we can save and review your custom order. You can
                    still preview the brief below.
                  </p>
                  <Link
                    href={accountHref("/custom-order", "custom")}
                    className="mt-4 inline-block rounded-full bg-[#343d30] px-6 py-3 text-sm text-white transition hover:bg-[#252c22]"
                  >
                    Sign in or create account
                  </Link>
                </div>
                <div className="rounded-2xl border border-dashed border-stone-300 p-5">
                  <p className="text-xs uppercase tracking-[0.18em] text-[#806d53]">
                    What the brief includes
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm leading-6 text-stone-600">
                    <li>Your name, phone, and email</li>
                    <li>Garment type and uploaded artwork</li>
                    <li>Placement, print size, and optional print text</li>
                  </ul>
                  <p className="mt-3 text-sm text-stone-600">
                    The live design preview stays on this page while you sign in.
                  </p>
                </div>
              </div>
            ) : (
              <form
                ref={formRef}
                onSubmit={submitOrder}
                className="mt-7 space-y-5"
              >
                {error && (
                  <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                    {error}
                  </p>
                )}
                {success && (
                  <div className="space-y-3 rounded-xl bg-green-50 p-4 text-sm text-green-700">
                    <p>{success}</p>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex rounded-full bg-[#343d30] px-5 py-2.5 text-white"
                      >
                        Continue to WhatsApp
                      </a>
                    )}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">
                    Full name *
                    <input
                      name="customerName"
                      required
                      autoComplete="name"
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    />
                  </label>
                  <label className="text-sm">
                    Phone number *
                    <input
                      name="phone"
                      required
                      type="tel"
                      placeholder="+233..."
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    />
                  </label>
                </div>

                <label className="block text-sm">
                  Email
                  <input
                    name="email"
                    type="email"
                    defaultValue={user.email ?? ""}
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <label className="block text-sm">
                  Garment *
                  <select
                    name="garmentType"
                    required
                    defaultValue=""
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  >
                    <option value="" disabled>
                      Select garment
                    </option>
                    <option>T-shirt</option>
                    <option>Dress</option>
                    <option>Set</option>
                    <option>Hoodie</option>
                    <option>Corporate outfit</option>
                    <option>Other</option>
                  </select>
                </label>

                <label className="block text-sm">
                  Upload artwork *
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      chooseArtwork(event.target.files?.[0])
                    }
                    className="mt-2 w-full rounded-xl border border-dashed border-stone-400 px-4 py-3"
                  />
                  <span className="mt-2 block text-xs text-stone-500">
                    JPG, PNG, or WebP, up to 10 MB
                  </span>
                </label>

                <label className="block text-sm">
                  Print text
                  <input
                    value={printText}
                    onChange={(event) => setPrintText(event.target.value)}
                    maxLength={60}
                    placeholder="Optional text"
                    className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm">
                    Placement
                    <select
                      value={placement}
                      onChange={(event) => setPlacement(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    >
                      <option>Front - centered</option>
                      <option>Front - left chest</option>
                      <option>Front - right chest</option>
                      <option>Back - centered</option>
                    </select>
                  </label>
                  <label className="text-sm">
                    Print size
                    <select
                      value={printSize}
                      onChange={(event) => setPrintSize(event.target.value)}
                      className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3"
                    >
                      <option>Small</option>
                      <option>Medium</option>
                      <option>Large</option>
                    </select>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#343d30] px-6 py-3.5 text-sm text-white transition hover:bg-[#252c22] disabled:opacity-60"
                >
                  {submitting ? "Submitting..." : "Submit custom order"}
                </button>
              </form>
            )}
          </section>

          <aside>
            <p className="text-sm font-medium">Design preview</p>
            <div className="relative mt-3 aspect-[9/11] overflow-hidden rounded-[2rem] bg-[#ded3c1]">
              <div className="absolute inset-x-[16%] bottom-[8%] top-[10%] rounded-t-[35%] rounded-b-[12%] bg-[#343d30]" />
              {artworkUrl && (
                <img
                  src={artworkUrl}
                  alt="Uploaded print artwork"
                  className="absolute z-10 object-contain"
                  style={{
                    width:
                      printSize === "Small"
                        ? "24%"
                        : printSize === "Large"
                          ? "42%"
                          : "34%",
                    left: placement.includes("Left")
                      ? "28%"
                      : placement.includes("Right")
                        ? "72%"
                        : "50%",
                    top: placement.includes("Back") ? "34%" : "40%",
                    transform:
                      placement.includes("Left") ||
                      placement.includes("Right")
                        ? "translate(-50%, -50%)"
                        : "translate(-50%, -50%)",
                  }}
                />
              )}
              {printText && (
                <p
                  className="absolute z-20 text-center text-xs font-bold text-white drop-shadow"
                  style={{
                    left: "50%",
                    top: placement.includes("Back") ? "58%" : "64%",
                    transform: "translateX(-50%)",
                  }}
                >
                  {printText}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
