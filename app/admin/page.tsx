import { AdminDashboardClient } from "@/app/components/admin-dashboard-client";

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
      <AdminDashboardClient initialOrders={[]} />
    </main>
  );
}
