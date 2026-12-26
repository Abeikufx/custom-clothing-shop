import Link from "next/link";
import { AdminDashboardClient } from "@/app/components/admin-dashboard-client";

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
      <div className="mt-6 rounded-2xl bg-[#e8f4fc] p-4 text-sm">
        Low-stock alerts live in <Link href="/admin/inventory" className="underline">Inventory</Link>. Review analytics, returns, proofs, and community queues from the admin nav.
      </div>
      <AdminDashboardClient initialOrders={[]} />
    </main>
  );
}
