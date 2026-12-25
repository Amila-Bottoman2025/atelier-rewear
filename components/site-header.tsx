"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Instagram, Menu, ShoppingBag, X } from "lucide-react";
import { INFO_PAGES, SITE } from "@/lib/config";
import { useCart } from "./cart-provider";

const NAV = [{ href: "/collections", label: "Collection" }, ...INFO_PAGES];

export function SiteHeader() {
  const pathname = usePathname();
  const { totals, openCart } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="wordmark" aria-label="ATELIER REWARE home">
          <span className="wordmark__name">ATELIER REWARE</span>
          <span className="wordmark__place">Johannesburg</span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className="site-nav__link" aria-current={isActive(item.href) ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <a
            href={SITE.instagramUrl}
            className="icon-btn"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`ATELIER REWARE on Instagram (${SITE.instagramHandle})`}
          >
            <Instagram size={18} strokeWidth={1.5} aria-hidden="true" />
          </a>
          <button type="button" className="icon-btn" onClick={openCart} aria-label={`Open cart, ${totals.itemCount} ${totals.itemCount === 1 ? "piece" : "pieces"}`}>
            <ShoppingBag size={18} strokeWidth={1.5} aria-hidden="true" />
            {totals.itemCount > 0 ? (
              <span className="cart-count" aria-hidden="true">
                {totals.itemCount}
              </span>
            ) : null}
          </button>
          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={20} strokeWidth={1.5} aria-hidden="true" /> : <Menu size={20} strokeWidth={1.5} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav id="mobile-nav" className="mobile-nav" aria-label="Mobile">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="mobile-nav__link"
              aria-current={isActive(item.href) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
              <span aria-hidden="true">→</span>
            </Link>
          ))}
          <a href={SITE.instagramUrl} className="mobile-nav__link" target="_blank" rel="noopener noreferrer" onClick={() => setMenuOpen(false)}>
            Instagram {SITE.instagramHandle}
            <span aria-hidden="true">↗</span>
          </a>
        </nav>
      ) : null}
    </header>
  );
}
