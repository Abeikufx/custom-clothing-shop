import { AdminGuard } from "./admin-guard";
import { AdminSignOut } from "./admin-sign-out";
import Link from "next/link";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/custom-orders", label: "Custom orders" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/discounts", label: "Discounts" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#eef6f9] px-4 py-3">
        <Link href="/" className="font-serif text-lg font-semibold tracking-tight text-[#062033]">
          MARS &amp; <span className="italic">CO.</span>
        </Link>
        <Link href="/" className="text-sm underline underline-offset-4">
          View storefront
        </Link>
      </div>
      <nav
        aria-label="Admin tools"
        className="flex flex-wrap gap-2 bg-[#0d6e8a] px-4 py-3"
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-full bg-[#eef6f9] px-4 py-2 text-sm font-medium text-[#0c2430]"
          >
            {link.label}
          </Link>
        ))}
        <AdminSignOut />
      </nav>
      {children}
    </AdminGuard>
  );
}
