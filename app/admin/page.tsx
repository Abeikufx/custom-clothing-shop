import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { SignOutButton } from "../components/SignOutButton";

type AdminDashboardStats = {
  orders_today: number | string;
  revenue_this_month: number | string;
  products_listed: number | string;
  customers: number | string;
};

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f7f3eb] p-8 text-[#29251f]">
          Loading admin dashboard...
        </main>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  await connection();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/account");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || profile?.role !== "admin") {
    redirect("/dashboard");
  }

  const { data: statsData, error: statsError } = await supabase
    .rpc("get_admin_dashboard_stats")
    .single();

  if (statsError || !statsData) {
    throw new Error(
      `Could not load admin dashboard statistics: ${statsError?.message ?? "No data returned."}`
    );
  }

  const stats = statsData as AdminDashboardStats;

  const { data: orders, error: ordersError } = await supabase
    .from("orders")
    .select("id, customer_name, status, order_items(product_name, quantity)")
    .order("created_at", { ascending: false })
    .limit(5);

  if (ordersError) {
    throw new Error(`Could not load recent orders: ${ordersError.message}`);
  }

  const dashboardStats = [
    ["Orders today", Number(stats.orders_today).toLocaleString()],
    [
      "Revenue this month",
      `GHS ${Number(stats.revenue_this_month).toFixed(2)}`,
    ],
    ["Products listed", Number(stats.products_listed).toLocaleString()],
    ["Customers", Number(stats.customers).toLocaleString()],
  ];

  return (
    <main className="min-h-screen bg-[#f7f3eb] px-6 py-8 text-[#29251f] sm:px-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#806d53]">
              Store administration
            </p>
            <h1 className="mt-2 font-serif text-4xl">Admin overview</h1>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/admin/products"
              className="text-sm underline underline-offset-4"
            >
              Manage products
            </Link>
            <Link
              href="/admin/orders"
              className="text-sm underline underline-offset-4"
            >
              Manage orders
            </Link>
            <Link
              href="/admin/custom-orders"
              className="text-sm underline underline-offset-4"
            >
              Custom orders
            </Link>
            <Link href="/" className="text-sm underline underline-offset-4">
              View storefront
            </Link>
            <SignOutButton />
          </div>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {dashboardStats.map(([label, value]) => (
            <article key={label} className="rounded-2xl bg-white p-5">
              <p className="text-sm text-stone-500">{label}</p>
              <p className="mt-3 font-serif text-3xl">{value}</p>
            </article>
          ))}
        </section>

        <section className="mt-8 rounded-2xl bg-white p-6">
          <h2 className="font-serif text-2xl">Recent orders</h2>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead>
                <tr className="border-b border-black/10 text-stone-500">
                  <th className="py-3 font-normal">Order</th>
                  <th className="py-3 font-normal">Customer</th>
                  <th className="py-3 font-normal">Item</th>
                  <th className="py-3 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-stone-500">
                      No orders have been placed yet.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-black/5 last:border-0"
                    >
                      <td className="py-4 break-all font-mono text-xs">
                        {order.id}
                      </td>
                      <td className="py-4">{order.customer_name}</td>
                      <td className="py-4">
                        {order.order_items
                          .map(
                            (item) =>
                              `${item.quantity} × ${item.product_name}`
                          )
                          .join(", ")}
                      </td>
                      <td className="py-4">
                        <span className="rounded-full bg-[#eee8dd] px-3 py-1 text-xs capitalize">
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}