"use client";


import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/lib/supabase";
import { formatPriceGhs } from "@/lib/format-price";
import { downloadCsv, toCsv, validateProductCsv } from "@/lib/csv";

type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price?: number | null;
  discount_percent?: number;
  delivery_fee?: number;
  image_url: string;
  image_urls?: string[] | null;
  description: string;
  is_active: boolean;
  created_at: string;
  occasion?: string | null;
  colour?: string | null;
  specs?: string | null;
  stock_quantity?: number | null;
  is_featured?: boolean | null;
  is_editors_pick?: boolean | null;
  is_limited?: boolean | null;
};

type ProductForm = {
  name: string;
  category: string;
  price: string;
  discount_percent: string;
  promo_code: string;
  promo_kind: string;
  promo_value: string;
  delivery_fee: string;
  free_delivery: boolean;
  image_urls: string;
  description: string;
  is_active: boolean;
  occasion: string;
  colour: string;
  specs: string;
  stock_quantity: string;
  is_featured: boolean;
  is_editors_pick: boolean;
  is_limited: boolean;
  sizes: string;
  members_only: boolean;
  publish_at: string;
  unpublish_at: string;
};

const emptyForm: ProductForm = {
  name: "",
  category: "",
  price: "",
  discount_percent: "",
  promo_code: "",
  promo_kind: "percent",
  promo_value: "",
  delivery_fee: "",
  free_delivery: true,
  image_urls: "",
  description: "",
  is_active: true,
  occasion: "",
  colour: "",
  specs: "",
  stock_quantity: "",
  is_featured: false,
  is_editors_pick: false,
  is_limited: false,
  sizes: "S, M, L, XL, 2XL",
  members_only: false,
  publish_at: "",
  unpublish_at: "",
};

function CogsCalculator() {
  const [blank, setBlank] = useState(40);
  const [print, setPrint] = useState(18);
  const [packaging, setPackaging] = useState(6);
  const [price, setPrice] = useState(120);
  const total = blank + print + packaging;
  const margin = price ? Math.round(((price - total) / price) * 100) : 0;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-4">
      <label className="text-sm">Blank<input type="number" value={blank} onChange={(event) => setBlank(Number(event.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
      <label className="text-sm">Print<input type="number" value={print} onChange={(event) => setPrint(Number(event.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
      <label className="text-sm">Packaging<input type="number" value={packaging} onChange={(event) => setPackaging(Number(event.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
      <label className="text-sm">Price<input type="number" value={price} onChange={(event) => setPrice(Number(event.target.value))} className="mt-1 w-full rounded-xl border px-3 py-2" /></label>
      <p className="sm:col-span-4 text-sm">COGS {formatPriceGhs(total)} · Margin {margin}%</p>
    </div>
  );
}

export default function AdminProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importErrors, setImportErrors] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (authError || !user) {
        router.replace("/account");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      if (cancelled) return;

      if (profileError || !["admin", "owner", "super_admin", "manager"].includes(profile?.role ?? "")) {
        router.replace("/dashboard");
        return;
      }

      const { data, error: productsError } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (cancelled) return;

      if (productsError) {
        setError(productsError.message);
      } else {
        setProducts(data ?? []);
      }

      setLoading(false);
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, [router]);

  function startEditing(product: Product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.original_price ?? product.price),
      discount_percent: Number(product.discount_percent) > 0 ? String(product.discount_percent) : "",
      delivery_fee: Number(product.delivery_fee) > 0 ? String(product.delivery_fee) : "",
      free_delivery: !(Number(product.delivery_fee) > 0),
      image_urls:
        product.image_urls?.length
          ? product.image_urls.join("\n")
          : product.image_url || "",
      description: product.description,
      is_active: product.is_active,
      occasion: product.occasion ?? "",
      colour: product.colour ?? "",
      specs: product.specs ?? "",
      stock_quantity: product.stock_quantity != null ? String(product.stock_quantity) : "",
      is_featured: Boolean(product.is_featured),
      is_editors_pick: Boolean(product.is_editors_pick),
      is_limited: Boolean(product.is_limited),
      sizes: "S, M, L, XL, 2XL",
      members_only: Boolean((product as Product & { members_only?: boolean }).members_only),
      publish_at: ((product as Product & { publish_at?: string | null }).publish_at ?? "").slice(0, 16),
      unpublish_at: ((product as Product & { unpublish_at?: string | null }).unpublish_at ?? "").slice(0, 16),
      promo_code: "",
      promo_kind: "percent",
      promo_value: "",
    });
    setError("");
    setNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setNotice("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const price = Number(form.price);
    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid price greater than zero.");
      return;
    }

    const deliveryFee = form.free_delivery ? 0 : Number(form.delivery_fee);
    if (!form.free_delivery && !(deliveryFee > 0)) {
      setError("Enter a delivery price, or tick Free delivery.");
      return;
    }

    const discountPercent = Number(form.discount_percent || 0);
    if (!(discountPercent >= 0 && discountPercent <= 90)) {
      setError("Discount must be between 0 and 90.");
      return;
    }
    const salePrice = Math.round(price * (100 - discountPercent)) / 100;
    const promoCode = form.promo_code.trim().toUpperCase();
    const promoValue = Number(form.promo_value);
    if (promoCode && !(promoValue > 0 && (form.promo_kind === "fixed" || promoValue <= 100))) {
      setError("Enter a valid amount for the discount code.");
      return;
    }
    setSaving(true);

    const imageUrls = Array.from(
      new Set(
        form.image_urls
          .split(/\r?\n/)
          .map((url) => url.trim())
          .filter(Boolean)
      )
    );
    const productData = {
      name: form.name.trim(),
      category: form.category.trim(),
      price: salePrice,
      original_price: price,
      discount_percent: discountPercent,
      delivery_fee: deliveryFee,
      image_urls: imageUrls,
      image_url: imageUrls[0] ?? "",
      description: form.description.trim(),
      is_active: form.is_active,
      occasion: form.occasion.trim() || null,
      colour: form.colour.trim() || null,
      specs: form.specs.trim() || null,
      stock_quantity: form.stock_quantity === "" ? null : Number(form.stock_quantity),
      is_featured: form.is_featured,
      is_editors_pick: form.is_editors_pick,
      is_limited: form.is_limited,
      available_sizes: form.sizes.trim() || null,
      members_only: form.members_only,
      publish_at: form.publish_at ? new Date(form.publish_at).toISOString() : null,
      unpublish_at: form.unpublish_at ? new Date(form.unpublish_at).toISOString() : null,
    };

    let result = editingId
      ? await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId).select("id").single()
      : await supabase.from("products").insert(productData).select("id").single();

    if (result.error && /occasion|colour|specs|stock_quantity|is_featured|is_editors_pick|is_limited|available_sizes|members_only|publish_at|unpublish_at/i.test(result.error.message)) {
      const fallbackData = {
        name: productData.name,
        category: productData.category,
        price: productData.price,
        original_price: productData.original_price,
        discount_percent: productData.discount_percent,
        delivery_fee: productData.delivery_fee,
        image_urls: productData.image_urls,
        image_url: productData.image_url,
        description: productData.description,
        is_active: productData.is_active,
      };
      result = editingId
        ? await supabase.from("products").update(fallbackData).eq("id", editingId).select("id").single()
        : await supabase.from("products").insert(fallbackData).select("id").single();
    }

    if (result.error) {
      setError(result.error.message);
      setSaving(false);
      return;
    }

    if (promoCode) {
      const { error: codeError } = await supabase.from("discount_codes").insert({
        code: promoCode,
        kind: form.promo_kind,
        value: promoValue,
        product_id: result.data?.id,
      });
      if (codeError) {
        window.alert("Product saved, but the code was not: " + codeError.message);
      }
    }
    const { data, error: loadError } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (loadError) {
      setError(loadError.message);
    } else {
      setProducts(data ?? []);
      setNotice(editingId ? "Product updated." : "Product added.");
      cancelEditing();
    }

    setSaving(false);
  }

  async function toggleActive(product: Product) {
    setError("");
    setNotice("");

    const { error: updateError } = await supabase
      .from("products")
      .update({ is_active: !product.is_active })
      .eq("id", product.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setProducts((current) =>
      current.map((item) =>
        item.id === product.id
          ? { ...item, is_active: !item.is_active }
          : item
      )
    );
  }

  async function importProducts() {
    const { rows, errors } = validateProductCsv(importText);
    setImportErrors(errors);
    if (rows.length === 0) return;
    const { error: importError } = await supabase.from("products").insert(
      rows.map((row) => ({
        name: row.name,
        category: row.category,
        price: row.price,
        original_price: row.price,
        description: row.description,
        image_url: row.image_url,
        is_active: row.is_active,
      }))
    );
    if (importError) {
      setImportErrors([importError.message]);
      return;
    }
    setNotice(`Imported ${rows.length} product${rows.length === 1 ? "" : "s"}.`);
    setImportOpen(false);
    setImportText("");
    const { data } = await supabase.from("products").select("*").order("created_at", { ascending: false });
    setProducts(data ?? []);
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }

    setError("");
    setNotice("");

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setProducts((current) =>
      current.filter((item) => item.id !== product.id)
    );
    setNotice("Product deleted.");

    if (editingId === product.id) {
      cancelEditing();
    }
  }

  if (loading) {
    return (
      <main className="sea-page min-h-screen bg-[#d7eefb] p-8 text-[#06243d]">
        Loading products...
      </main>
    );
  }

  return (
    <main className="sea-page min-h-screen bg-[#d7eefb] px-6 py-8 text-[#06243d] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
          <div>
            <Link
              href="/admin"
              className="text-sm underline underline-offset-4"
            >
              Back to admin dashboard
            </Link>
            <h1 className="mt-3 font-serif text-4xl">Products</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  "mars-products.csv",
                  toCsv(
                    products.map((product) => ({
                      name: product.name,
                      category: product.category,
                      price: product.price,
                      description: product.description,
                      image_url: product.image_url,
                      is_active: product.is_active,
                    }))
                  )
                )
              }
              className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
            >
              Export products CSV
            </button>
            <button type="button" onClick={() => setImportOpen(true)} className="rounded-full border px-4 py-2 text-sm">
              Import products CSV
            </button>
            <Link href="/" className="text-sm underline underline-offset-4">
              View storefront
            </Link>
          </div>
        </header>

        {importOpen && (
          <section className="mt-6 rounded-2xl bg-white p-5">
            <h2 className="font-serif text-2xl">Import products</h2>
            <p className="mt-2 text-sm text-[#2f5270]">Required columns: name, category, price. Optional: description, image_url, is_active.</p>
            <textarea value={importText} onChange={(event) => setImportText(event.target.value)} rows={8} className="mt-3 w-full rounded-xl border px-3 py-2 text-sm" placeholder="name,category,price,description,image_url,is_active" />
            {importErrors.length > 0 && (
              <ul className="mt-2 list-disc pl-5 text-sm text-red-700">
                {importErrors.map((item) => <li key={item}>{item}</li>)}
              </ul>
            )}
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => void importProducts()} className="rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white">Validate and import</button>
              <button type="button" onClick={() => setImportOpen(false)} className="rounded-full border px-4 py-2 text-sm">Cancel</button>
            </div>
          </section>
        )}

        {error && (
          <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        {notice && (
          <p className="mt-6 rounded-xl bg-green-50 p-4 text-sm text-green-700">
            {notice}
          </p>
        )}

        <section className="mt-8 rounded-2xl bg-[#e8f4fc] p-6 sm:p-8">
          <h2 className="font-serif text-2xl">
            {editingId ? "Edit product" : "Add a product"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="mt-6 grid gap-4 sm:grid-cols-2"
          >
            <label className="text-sm">
              Product name
              <input
                required
                value={form.name}
                onChange={(event) =>
                  setForm({ ...form, name: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
            </label>

            <label className="text-sm">
              Category
              <input
                required
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
            </label>

            <label className="text-sm">
              Price in GHS
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={form.price}
                onChange={(event) =>
                  setForm({ ...form, price: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.free_delivery}
                onChange={(event) =>
                  setForm({ ...form, free_delivery: event.target.checked })
                }
              />
              Free delivery
            </label>

            {!form.free_delivery && (
              <label className="text-sm">
                Delivery price in GHS
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.delivery_fee}
                  onChange={(event) =>
                    setForm({ ...form, delivery_fee: event.target.value })
                  }
                  className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
                />
              </label>
            )}

            <label className="text-sm">
              Discount % (optional)
              <input
                type="number"
                min="0"
                max="90"
                step="0.01"
                value={form.discount_percent}
                onChange={(event) =>
                  setForm({ ...form, discount_percent: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
            </label>

            <fieldset className="grid gap-3 rounded-xl border border-[#8fb6d4] p-4 sm:col-span-2 sm:grid-cols-3">
              <legend className="px-1 text-sm">Product discount code (optional)</legend>
              <input
                placeholder="Code, e.g. SHIRT10"
                aria-label="Discount code"
                value={form.promo_code}
                onChange={(event) => setForm({ ...form, promo_code: event.target.value })}
                className="rounded-xl border border-[#8fb6d4] px-4 py-3 text-sm"
              />
              <select
                aria-label="Discount type"
                value={form.promo_kind}
                onChange={(event) => setForm({ ...form, promo_kind: event.target.value })}
                className="rounded-xl border border-[#8fb6d4] px-4 py-3 text-sm"
              >
                <option value="percent">Percentage off (%)</option>
                <option value="fixed">Fixed amount off (GHS)</option>
              </select>
              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Amount"
                aria-label="Discount amount"
                value={form.promo_value}
                onChange={(event) => setForm({ ...form, promo_value: event.target.value })}
                className="rounded-xl border border-[#8fb6d4] px-4 py-3 text-sm"
              />
            </fieldset>

            <label className="text-sm sm:col-span-2">
              Product photo URLs (one per line)
              <textarea
                rows={4}
                value={form.image_urls}
                onChange={(event) =>
                  setForm({ ...form, image_urls: event.target.value })
                }
                placeholder={"/shirt-front.jpg\n/shirt-back.jpg"}
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
              <span className="mt-1 block text-xs text-[#3a5d78]">
                Use public image URLs or paths, one per line. The first photo
                is used as the main product image.
              </span>
            </label>

            <label className="text-sm sm:col-span-2">
              Description
              <textarea
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3"
              />
            </label>

            <label className="text-sm">Occasion
              <input value={form.occasion} onChange={(event) => setForm({ ...form, occasion: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="text-sm">Colour
              <input value={form.colour} onChange={(event) => setForm({ ...form, colour: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="text-sm">Sizes
              <input value={form.sizes} onChange={(event) => setForm({ ...form, sizes: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="text-sm">Stock quantity
              <input type="number" min="0" value={form.stock_quantity} onChange={(event) => setForm({ ...form, stock_quantity: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="text-sm sm:col-span-2">Specs
              <textarea rows={2} value={form.specs} onChange={(event) => setForm({ ...form, specs: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_featured} onChange={(event) => setForm({ ...form, is_featured: event.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_editors_pick} onChange={(event) => setForm({ ...form, is_editors_pick: event.target.checked })} /> Editor&apos;s pick</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.is_limited} onChange={(event) => setForm({ ...form, is_limited: event.target.checked })} /> Limited edition / drop</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.members_only} onChange={(event) => setForm({ ...form, members_only: event.target.checked })} /> Members-only secret colourway</label>
            <label className="text-sm">Publish at
              <input type="datetime-local" value={form.publish_at} onChange={(event) => setForm({ ...form, publish_at: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>
            <label className="text-sm">Unpublish at
              <input type="datetime-local" value={form.unpublish_at} onChange={(event) => setForm({ ...form, unpublish_at: event.target.value })} className="mt-2 w-full rounded-xl border border-[#8fb6d4] px-4 py-3" />
            </label>

            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(event) =>
                  setForm({ ...form, is_active: event.target.checked })
                }
              />
              Active and visible in the shop
            </label>

            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#0d5ea8] px-6 py-3 text-sm text-white disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save changes"
                    : "Add product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEditing}
                  className="rounded-full border border-black/20 px-6 py-3 text-sm"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="mt-8 rounded-3xl bg-white p-5">
          <h2 className="font-serif text-2xl">COGS calculator</h2>
          <p className="mt-2 text-sm text-[#2f5270]">Blank + print + packaging against selling price, in GHS.</p>
          <CogsCalculator />
        </section>

        <section className="mt-8">
          <h2 className="font-serif text-2xl">Product list</h2>

          {products.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-[#e8f4fc] p-6 text-sm text-[#2f5270]">
              No products yet. Add your first product above.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="flex flex-col gap-4 rounded-2xl bg-[#e8f4fc] p-5 sm:flex-row sm:items-center"
                >
                  {(product.image_urls?.[0] || product.image_url) ? (
                    <img
                      src={product.image_urls?.[0] || product.image_url}
                      alt={product.name}
                      className="h-24 w-24 rounded-xl bg-[#d4ebf8] object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center rounded-xl bg-[#d4ebf8] text-xs text-[#3a5d78]">
                      No image
                    </div>
                  )}

                  <div className="flex-1">
                    <p className="text-xs uppercase tracking-wide text-[#3a5d78]">
                      {product.category}
                    </p>
                    <h3 className="mt-1 font-serif text-xl">{product.name}</h3>
                    <p className="mt-1 text-sm">
                      {formatPriceGhs(Number(product.price))}{Number(product.discount_percent) > 0 ? ` (${Number(product.discount_percent)}% off ${formatPriceGhs(Number(product.original_price))})` : ""}
                    </p>
                    <p className="mt-1 text-xs text-[#3a5d78]">
                      {Number(product.delivery_fee) > 0
                        ? `Delivery: ${formatPriceGhs(Number(product.delivery_fee))}`
                        : "Free delivery"}
                    </p>
                    <p className="mt-1 text-xs text-[#3a5d78]">
                      {product.is_active ? "Active" : "Hidden"}
                    </p>
                    <p className="mt-1 text-xs text-[#3a5d78]">
                      {(product.image_urls?.length ||
                        (product.image_url ? 1 : 0))}{" "}
                      photo
                      {(product.image_urls?.length ||
                        (product.image_url ? 1 : 0)) === 1
                        ? ""
                        : "s"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(product)}
                      className="rounded-full border border-black/20 px-4 py-2 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleActive(product)}
                      className="rounded-full border border-black/20 px-4 py-2 text-sm"
                    >
                      {product.is_active ? "Hide" : "Activate"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteProduct(product)}
                      className="rounded-full border border-red-300 px-4 py-2 text-sm text-red-700"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}