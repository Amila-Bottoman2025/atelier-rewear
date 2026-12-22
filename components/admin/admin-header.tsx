import Link from "next/link";
import { AdminLogoutButton } from "./logout-button";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminHeader({ current }: { current: string }) {
  return (
    <>
      <div className="row-wrap" style={{ justifyContent: "space-between", marginBottom: 8 }}>
        <div>
          <p className="eyebrow">Atelier Rewear · Store admin</p>
          <h1 className="page-title" style={{ fontSize: "clamp(2rem, 4vw, 3rem)" }}>
            {LINKS.find((link) => link.href === current)?.label ?? "Admin"}
          </h1>
        </div>
        <AdminLogoutButton />
      </div>
      <nav className="admin-nav" aria-label="Admin">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} aria-current={current === link.href ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
