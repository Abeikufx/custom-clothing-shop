import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { SignOutButton } from "../components/SignOutButton";
import {
  AdminDashboardShell,
  type RecentOrder,
} from "../components/admin-dashboard-client";

type AdminDashboardStats = {
  orders_today: number | string;
  revenue_this_month: number | string;
  products_listed: number | string;
  customers: number | string;
};

async function AdminDashboardContent() {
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
    .select(
      "id, customer_name, customer_email, total_amount, created_at, status, payment_status, payment_reference, order_items(product_name, quantity, size, image_url)"
    )
    .order("created_at", { ascending: false })
    .limit(20);

  if (ordersError) {
    throw new Error(`Could not load recent orders: ${ordersError.message}`);
  }

  const dashboardStats: Array<[string, string]> = [
    ["Orders today", Number(stats.orders_today).toLocaleString()],
    [
      "Revenue this month",
      `GHS ${Number(stats.revenue_this_month).toFixed(2)}`,
    ],
    ["Products listed", Number(stats.products_listed).toLocaleString()],
    ["Customers", Number(stats.customers).toLocaleString()],
  ];

  return (
    <AdminDashboardShell
      stats={dashboardStats}
      initialOrders={(orders ?? []) as RecentOrder[]}
      headerActions={
        <>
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
        </>
      }
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen w-full bg-[#090c08] p-8 text-[#f3efe6]">
          Loading admin dashboard...
        </main>
      }
    >
      <AdminDashboardContent />
    </Suspense>
  );
}