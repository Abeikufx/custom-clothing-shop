import { AdminGuard } from "./admin-guard";
import { AdminSignOut } from "./admin-sign-out";
import Link from "next/link";

const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/stores", label: "Stores" },
  { href: "/inbox", label: "Inbox" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/custom-orders", label: "Studio proofs" },
  { href: "/admin/returns", label: "Returns" },
  { href: "/admin/community", label: "Community" },
  { href: "/admin/royalties", label: "Royalties" },
  { href: "/admin/aftercare", label: "Aftercare" },
  { href: "/admin/analytics", label: "Analytics" },
  { href: "/admin/discounts", label: "Discounts" },
  { href: "/admin/staff", label: "Staff" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/settings", label: "Settings" },
  { href: "/admin/carts", label: "Carts" },
  { href: "/admin/audit", label: "Audit" },
  { href: "/admin/security", label: "Security" },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminGuard>
      <div className="sea-page min-h-screen text-[#06243d]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#7ec4f0]/20 bg-[#041526] px-4 py-3 text-white">
          <Link href="/" className="font-serif text-lg font-semibold tracking-tight text-white">
            MARS &amp; <span className="italic text-[#7ec4f0]">CO.</span>
          </Link>
          <Link href="/" className="text-sm text-[#d6ebf8] underline underline-offset-4 hover:text-white">
            View storefront
          </Link>
        </div>
        <nav
          aria-label="Admin tools"
          className="flex flex-wrap gap-2 bg-[#072a4a] px-4 py-3"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full bg-[#e8f4fc] px-4 py-2 text-sm font-medium text-[#06243d] transition hover:bg-white"
            >
              {link.label}
            </Link>
          ))}
          <AdminSignOut />
        </nav>
        {children}
      </div>
    </AdminGuard>
  );
}
