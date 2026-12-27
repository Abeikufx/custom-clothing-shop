"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { StorefrontHeader } from "@/app/components/storefront-header";
import { StorefrontFooter } from "@/app/components/storefront-footer";
import { supabase } from "@/lib/supabase";
import { ReorderButton } from "./reorder-button";
import { AddressBook } from "./address-book";
import { StudioProofs } from "./studio-proofs";
import { MeasurementProfiles } from "@/app/components/measurement-profiles";
import { Wave3DashboardPanels } from "./wave3-panels";
import { formatPriceGhs } from "@/lib/format-price";
import { parseSavedForLater, readSavedForLaterRaw, subscribeSavedForLater } from "@/lib/saved-for-later";

type Item = { product_id: string | null; product_name: string; unit_price: number; quantity: number; size?: string | null };
type Order = {
  id: string; status: string; payment_status: string; total: number; created_at: string;
  customer_name: string | null; phone: string | null; address: string | null; city: string | null; region: string | null;
  delivery_notes: string | null; order_items: Item[];
};
type Wish = { id: string; products: { id: string; name: string; price: number; image_url: string | null } | null };

const STEPS = ["pending", "processing", "ready", "shipped", "delivered"];
const pill = "rounded-full px-4 py-2 text-xs capitalize transition active:scale-95 ";
const chip = (on: boolean) => pill + (on ? "bg-[#0d6e8a] text-white" : "bg-white hover:bg-[#d7eef4]");

export default function CustomerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("orders");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const savedRaw = useSyncExternalStore(subscribeSavedForLater, readSavedForLaterRaw, () => "[]");
  const savedItems = useMemo(() => parseSavedForLater(savedRaw), [savedRaw]);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: { user: me } } = await supabase.auth.getUser();
      if (!active) return;
      if (!me) return router.replace("/account");
      const [o, w] = await Promise.all([
        supabase.from("orders").select("*, order_items(*)").eq("user_id", me.id).order("created_at", { ascending: false }),
        supabase.from("wishlist_items").select("id, products(id, name, price, image_url)").eq("user_id", me.id),
      ]);
      if (!active) return;
      setUser(me);
      setName(me.user_metadata?.name || me.email?.split("@")[0] || "Customer");
      setOrders((o.data ?? []) as unknown as Order[]);
      setWishes((w.data ?? []) as unknown as Wish[]);
      setMessage(o.error?.message || w.error?.message || "");
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    if (error) return setMessage(error.message);
    router.replace("/account");
  }

  async function saveName(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setMessage("Enter your name.");
    const { data, error } = await supabase.auth.updateUser({ data: { name: name.trim() } });
    if (error) return setMessage(error.message);
    setUser(data.user);
    setMessage("Name saved.");
  }

  async function removeWish(id: string) {
    const { error } = await supabase.from("wishlist_items").delete().eq("id", id);
    if (error) return setMessage(error.message);
    setWishes((list) => list.filter((w) => w.id !== id));
  }

  async function copy(id: string) {
    try {
      await navigator.clipboard.writeText(id);
      setMessage("Order number copied.");
    } catch {
      setMessage("Could not copy.");
    }
  }

  if (loading) {
    return <main className="min-h-screen animate-pulse bg-[#eef6f9] p-8 text-[#0c2430]">Loading your account...</main>;
  }

  const shown = orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (o.id + " " + o.order_items.map((i) => i.product_name).join(" ")).toLowerCase().includes(query.trim().toLowerCase())
  );
  const cards = [
    { key: "orders", label: "Orders", value: orders.length },
    { key: "wishlist", label: "Wishlist", value: wishes.length },
    { key: "saved", label: "Saved", value: savedItems.length },
    { key: "addresses", label: "Addresses", value: "Book" },
    { key: "profile", label: "Profile", value: "Edit" },
    { key: "studio", label: "Studio", value: "Proofs" },
    { key: "rewards", label: "Rewards", value: "VIP" },
  ];

  return (
    <>
      <StorefrontHeader showSearch={false} />
      <main className="min-h-screen bg-[#eef6f9] px-4 py-8 pb-24 text-[#0c2430] sm:px-6 sm:pb-8 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-end justify-between gap-4 border-b border-black/10 pb-5">
          <h1 className="font-serif text-3xl sm:text-4xl">
            Welcome, {user?.user_metadata?.name || user?.email?.split("@")[0]}
          </h1>
          <Link href="/inbox" className="ml-auto shrink-0 rounded-full bg-[#062033] px-4 py-2 text-sm text-white">Inbox</Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="shrink-0 rounded-full border border-black/15 px-4 py-2 text-sm transition hover:bg-[#d7eef4]"
          >
            Sign out
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {cards.map((c) => (
            <button key={c.key} type="button" aria-pressed={tab === c.key} onClick={() => { setTab(c.key); setMessage(""); }}
              className={"rounded-2xl p-4 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-md " + (tab === c.key ? "bg-[#0d6e8a] text-white" : "bg-white")}>
              <span className="block text-xs">{c.label}</span>
              <span className="mt-2 block font-serif text-2xl">{c.value}</span>
            </button>
          ))}
        </div>

        {message && <p role="status" className="mt-4 rounded-xl bg-white p-3 text-sm">{message}</p>}
        {user && (tab === "profile" || tab === "rewards") && <Wave3DashboardPanels userId={user.id} />}

        {tab === "orders" && (
          <section className="mt-6 space-y-4">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search your orders..." aria-label="Search orders"
              className="w-full rounded-full border border-black/15 bg-white px-5 py-3 text-sm" />
            <div className="flex flex-wrap gap-2">
              {["all", ...STEPS, "cancelled"].map((s) => (
                <button key={s} type="button" onClick={() => setFilter(s)} className={chip(filter === s)}>{s}</button>
              ))}
            </div>
            {shown.length === 0 && (
              <p className="rounded-2xl bg-white p-6 text-sm">No orders here. <Link href="/collection" className="underline">Browse the collection</Link></p>
            )}
            {shown.map((order) => {
              const open = openId === order.id;
              const step = STEPS.indexOf(order.status);
              return (
                <article key={order.id} className="rounded-2xl bg-white p-5 shadow-sm">
                  <button type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : order.id)} className="flex w-full items-center justify-between gap-3 text-left">
                    <span>
                      <span className="block font-medium">{order.order_items.map((i) => i.product_name).join(", ") || "Order"}</span>
                      <span className="text-xs text-stone-500">{new Date(order.created_at).toLocaleDateString()} &middot; <span className="capitalize">{order.status}</span></span>
                    </span>
                    <span className="shrink-0 text-right text-sm">
                      {formatPriceGhs(Number(order.total))}
                      <span className="block text-xs underline">{open ? "Hide" : "View"}</span>
                    </span>
                  </button>

                  {order.status !== "cancelled" && (
                    <div className="mt-4 grid grid-cols-5 gap-1">
                      {STEPS.map((s, i) => (
                        <div key={s} className="text-center">
                          <div className={"h-2 rounded-full transition-all duration-700 " + (i <= step ? "bg-[#0d6e8a]" : "bg-[#c5e4ee]")} />
                          <span className={"text-[10px] capitalize " + (i === step ? "font-semibold" : "text-stone-400")}>{s}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {open && (
                    <div className="mt-4 border-t border-black/10 pt-4 text-sm">
                      <ul className="space-y-2">
                        {order.order_items.map((i, n) => (
                          <li key={n} className="flex justify-between gap-3">
                            <span>{i.quantity} &times; {i.product_name}{i.size ? " (" + i.size + ")" : ""}</span>
                            <span>{formatPriceGhs(Number(i.unit_price) * i.quantity)}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-4 rounded-xl bg-[#eef6f9] p-4">
                        <p>{order.customer_name}</p>
                        <p>{order.phone}</p>
                        <p>{[order.address, order.city, order.region].filter(Boolean).join(", ")}</p>
                        <p className="mt-2 whitespace-pre-line">{order.delivery_notes}</p>
                        <p className="mt-2 capitalize">Payment: {order.payment_status}</p>
                      </div>
                      <Link href={"/dashboard/orders/" + order.id} className="mr-4 mt-3 inline-block text-xs font-semibold underline">View full details</Link>
                      <button type="button" onClick={() => void copy(order.id)} className="mt-3 text-xs underline">Copy order number</button>
                      <ReorderButton order={order} />
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        )}

        {tab === "wishlist" && (
          <section className="mt-6">
            <button
              type="button"
              className="mb-4 rounded-full bg-[#0d5ea8] px-4 py-2 text-sm text-white"
              onClick={() => {
                void supabase.rpc("create_wishlist_share", { p_title: "Drop a hint" }).then(({ data, error }) => {
                  if (error || !data) {
                    setMessage("Could not create a shareable wishlist link.");
                    return;
                  }
                  const url = `${window.location.origin}/wishlist/${data}`;
                  void navigator.clipboard.writeText(url);
                  setMessage(`Shareable wishlist copied: ${url}`);
                });
              }}
            >
              Drop a hint
            </button>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {wishes.length === 0 && <p className="col-span-full text-sm">Nothing saved yet.</p>}
            {wishes.map((w) => (
              <article key={w.id} className="rounded-2xl bg-white p-3 shadow-sm transition hover:-translate-y-1">
                {w.products ? (
                  <Link href={"/products/" + w.products.id}>
                    <img src={w.products.image_url || "/dress.svg"} alt={w.products.name} className="h-40 w-full rounded-xl object-cover" />
                    <p className="mt-2 text-sm">{w.products.name}</p>
                    <p className="text-sm font-medium">{formatPriceGhs(Number(w.products.price))}</p>
                  </Link>
                ) : <p className="text-sm">No longer available.</p>}
                <button type="button" onClick={() => void removeWish(w.id)} className="mt-2 text-xs underline">Remove</button>
              </article>
            ))}
          </div>
          </section>
        )}

        {tab === "saved" && (
          <section className="mt-6 space-y-3">
            {savedItems.length === 0 && <p className="text-sm">Nothing saved for later.</p>}
            {savedItems.map((item, index) => (
              <p key={`${item.productId ?? item.name}-${index}`} className="rounded-2xl bg-white p-4 text-sm">
                {item.name} · size {item.size || "not selected"}
              </p>
            ))}
            <a href="/bag" className="inline-block text-sm underline">Manage saved items in your bag</a>
          </section>
        )}

        {tab === "addresses" && user && <AddressBook userId={user.id} />}

        {tab === "studio" && user && (
          <>
            <div className="mt-6">
              <MeasurementProfiles
                unit="cm"
                measurements={{}}
                onLoad={() => {
                  router.push("/custom-studio");
                }}
              />
            </div>
            <StudioProofs userId={user.id} />
          </>
        )}

        {tab === "rewards" && (
          <section className="mt-6 rounded-2xl bg-white p-6 text-sm">
            <p>View points, VIP progress, referrals, and birthday rewards.</p>
            <a href="/rewards" className="mt-3 inline-block underline">Open MARS Rewards</a>
          </section>
        )}

        {tab === "profile" && (
          <form onSubmit={saveName} className="mt-6 rounded-2xl bg-white p-6">
            <p className="text-sm text-stone-600">{user?.email}</p>
            <label className="mt-4 block text-sm">
              Your name
              <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} className="mt-2 block w-full rounded-xl border border-stone-300 px-4 py-3" />
            </label>
            <button type="submit" className="mt-4 rounded-full bg-[#0d6e8a] px-6 py-3 text-sm text-white transition active:scale-95">Save name</button>
          </form>
        )}
      </div>
      </main>
      <StorefrontFooter />
    </>
  );
}
