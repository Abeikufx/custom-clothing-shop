"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { ReorderButton } from "./reorder-button";
import { OrderProgress, ProfileName } from "./account-extras";

type OrderItem = {
  product_id: string | null;
  product_name: string;
  unit_price: number;
  quantity: number;
  size: string | null;
};

type Order = {
  id: string;
  status: string;
  total: number;
  created_at: string;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  region: string | null;
  delivery_notes: string | null;
  order_items: OrderItem[];
};

type WishlistItem = {
  id: string;
  product_id: string;
  products: {
    id: string;
    name: string;
    category: string;
    price: number;
    image_url: string | null;
  } | null;
};

export default function CustomerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("orders");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      const {
        data: { user: signedInUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (!active) return;

      if (authError || !signedInUser) {
        router.replace("/account");
        return;
      }

      setUser(signedInUser);

      const { data, error: ordersError } = await supabase
        .from("orders")
        .select(
          "id, status, total, created_at, customer_name, phone, address, city, region, delivery_notes, order_items(product_id, product_name, unit_price, quantity, size)"
        )
        .eq("user_id", signedInUser.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (ordersError) {
        setError(ordersError.message);
      } else {
        setOrders((data ?? []) as Order[]);
      }

      const { data: wishlistData, error: wishlistError } = await supabase
        .from("wishlist_items")
        .select(
          "id, product_id, products(id, name, category, price, image_url)"
        )
        .eq("user_id", signedInUser.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (wishlistError) {
        setError(wishlistError.message);
      } else {
        setWishlistItems((wishlistData ?? []) as unknown as WishlistItem[]);
      }

      setLoading(false);
    }

    void loadDashboard();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        router.replace("/account");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function signOut() {
    setError("");

    const { error: signOutError } = await supabase.auth.signOut();

    if (signOutError) {
      setError(signOutError.message);
      return;
    }

    router.replace("/account");
  }

  async function removeWishlistItem(wishlistId: string) {
    setError("");

    const { error: removeError } = await supabase
      .from("wishlist_items")
      .delete()
      .eq("id", wishlistId);

    if (removeError) {
      setError(removeError.message);
      return;
    }

    setWishlistItems((current) =>
      current.filter((item) => item.id !== wishlistId)
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f7f3eb] p-8 text-[#29251f]">
        Loading your account...
      </main>
    );
  }

  const name =
    user?.user_metadata?.name ||
    user?.email?.split("@")[0] ||
    "Customer";

  return (
    <main className="min-h-screen bg-[#f7f3eb] px-6 py-8 text-[#29251f] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex items-center justify-between border-b border-black/10 pb-5">
          <Link href="/" className="font-serif text-2xl">
            MARS &amp; CO.
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="text-sm underline"
          >
            Sign out
          </button>
        </header>

        <p className="mt-10 text-xs uppercase tracking-[0.2em] text-[#806d53]">
          Your account
        </p>
        <h1 className="mt-2 font-serif text-4xl sm:text-5xl">
          Welcome, {name}
        </h1>
        <p className="mt-3 text-stone-600">{user?.email}</p>

        {error && (
          <p className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="mt-10 grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl bg-white p-6">
            <p className="text-sm text-stone-500">Orders</p>
            <p className="mt-3 font-serif text-3xl">{orders.length}</p>
            <p className="mt-2 text-sm text-stone-600">
              {orders.length === 1 ? "One saved order" : "Saved orders"}
            </p>
          </article>

          <article className="rounded-2xl bg-white p-6">
            <p className="text-sm text-stone-500">Wishlist</p>
            <p className="mt-3 font-serif text-3xl">{wishlistItems.length}</p>
            <p className="mt-2 text-sm text-stone-600">
              Saved favourite products
            </p>
          </article>

          <article className="rounded-2xl bg-white p-6">
            <p className="text-sm text-stone-500">Shopping bag</p>
            <p className="mt-3 font-serif text-2xl">Ready when you are</p>
            <Link
              href="/bag"
              className="mt-3 inline-block text-sm underline underline-offset-4"
            >
              View your bag
            </Link>
          </article>
        </section>

        <nav className="mt-8 flex gap-2" aria-label="Account sections">
          {["orders", "wishlist", "profile"].map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={tab === t}
              onClick={() => setTab(t)}
              className={"rounded-full px-5 py-2 text-sm capitalize " + (tab === t ? "bg-[#343d30] text-white" : "bg-white")}
            >
              {t}
            </button>
          ))}
        </nav>

        {tab === "wishlist" && (
        <section className="mt-8 rounded-2xl bg-white p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-serif text-2xl">Your wishlist</h2>
            <Link
              href="/collection"
              className="text-sm underline underline-offset-4"
            >
              Browse products
            </Link>
          </div>

          {wishlistItems.length === 0 ? (
            <p className="mt-5 text-sm text-stone-600">
              You have not saved any products yet.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {wishlistItems.map((item) => (
                <article
                  key={item.id}
                  className="overflow-hidden rounded-2xl border border-black/10"
                >
                  {item.products ? (
                    <Link
                      href={`/products/${item.products.id}`}
                      className="block bg-[#eee8dd]"
                    >
                      {item.products.image_url ? (
                        <img
                          src={item.products.image_url}
                          alt={item.products.name}
                          className="h-52 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-52 items-center justify-center text-sm text-stone-500">
                          Image coming soon
                        </div>
                      )}
                    </Link>
                  ) : (
                    <div className="flex h-52 items-center justify-center bg-[#eee8dd] px-4 text-center text-sm text-stone-500">
                      This product is no longer available.
                    </div>
                  )}
                  <div className="p-4">
                    {item.products && (
                      <>
                        <p className="text-xs uppercase tracking-wide text-[#806d53]">
                          {item.products.category}
                        </p>
                        <h3 className="mt-1 font-serif text-xl">
                          <Link href={`/products/${item.products.id}`}>
                            {item.products.name}
                          </Link>
                        </h3>
                        <p className="mt-2 text-sm">
                          GHS {Number(item.products.price).toFixed(2)}
                        </p>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeWishlistItem(item.id)}
                      className="mt-4 text-sm underline underline-offset-4"
                    >
                      Remove
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        )}

        {tab === "orders" && (
        <section className="mt-8 rounded-2xl bg-white p-6 sm:p-8">
          <h2 className="font-serif text-2xl">Your recent orders</h2>

          {orders.length === 0 ? (
            <div className="mt-5">
              <p className="text-sm text-stone-600">
                You have not placed an order yet.
              </p>
              <Link
                href="/"
                className="mt-5 inline-block rounded-full bg-[#343d30] px-6 py-3 text-sm text-white"
              >
                Continue shopping
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {orders.map((order) => (
                <article
                  key={order.id}
                  className="rounded-2xl border border-black/10 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.16em] text-[#806d53]">
                        Order
                      </p>
                      <p className="mt-1 break-all font-mono text-xs text-stone-600">
                        {order.id}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="rounded-full bg-[#eee8dd] px-3 py-1 text-xs capitalize">
                        {order.status}
                      </p>
                      <p className="mt-2 font-medium">
                        GHS {Number(order.total).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-stone-500">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                  <OrderProgress status={order.status} />

                  <div className="mt-4 rounded-xl bg-[#f7f3eb] p-4 text-sm">
                    <p className="font-medium">Delivery details</p>
                    <p className="mt-2">
                      {order.customer_name || "Name not provided"}
                    </p>
                    <p>{order.phone || "Phone not provided"}</p>
                    <p>{order.address || "Address not provided"}</p>
                    <p>
                      {[order.city, order.region].filter(Boolean).join(", ") ||
                        "Location not provided"}
                    </p>
                    {order.delivery_notes && (
                      <p className="mt-2 text-stone-600">
                        Notes: {order.delivery_notes}
                      </p>
                    )}
                  </div>

                  <ul className="mt-4 divide-y divide-black/10">
                    {order.order_items.map((item, index) => (
                      <li
                        key={`${order.id}-${index}`}
                        className="flex justify-between gap-4 py-3 text-sm"
                      >
                        <span>
                          {item.quantity} × {item.product_name}{item.size ? ` · Size ${item.size}` : ""}
                        </span>
                        <span>
                          GHS{" "}
                          {(
                            Number(item.unit_price) *
                            Number(item.quantity)
                          ).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <ReorderButton order={order} />
                </article>
              ))}
            </div>
          )}
        </section>
        )}

        {tab === "profile" && (
          <ProfileName current={name} email={user?.email} onSaved={setUser} />
        )}
      </div>
    </main>
  );
}