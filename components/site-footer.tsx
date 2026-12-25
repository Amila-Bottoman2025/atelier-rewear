import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { INFO_PAGES, SITE } from "@/lib/config";

export function SiteFooter() {
  const year = 2026;
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <p className="site-footer__name">ATELIER REWARE</p>
            <p className="site-footer__blurb">
              Curated pre-loved designer, timeless classics and vintage finds. Kept in {SITE.city}, shipped across South Africa.
            </p>
            <p className="eyebrow" style={{ color: "var(--bone-3)" }}>
              A project by {SITE.credit}
            </p>
          </div>

          <div>
            <p className="footer-col__title">Shop</p>
            <ul className="footer-col__list">
              <li>
                <Link href="/collections" className="footer-col__link">
                  The full archive
                </Link>
              </li>
              <li>
                <Link href="/collections?department=women" className="footer-col__link">
                  Women
                </Link>
              </li>
              <li>
                <Link href="/collections?department=men" className="footer-col__link">
                  Men
                </Link>
              </li>
              <li>
                <Link href="/collections?sort=price-asc" className="footer-col__link">
                  Lowest price first
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="footer-col__title">Help</p>
            <ul className="footer-col__list">
              {INFO_PAGES.map((page) => (
                <li key={page.href}>
                  <Link href={page.href} className="footer-col__link">
                    {page.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="footer-col__title">Elsewhere</p>
            <ul className="footer-col__list">
              <li>
                <a href={SITE.instagramUrl} className="footer-col__link" target="_blank" rel="noopener noreferrer">
                  Instagram {SITE.instagramHandle}
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={SITE.yagaUrl} className="footer-col__link" target="_blank" rel="noopener noreferrer">
                  Yaga shop
                  <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link href="/info/contact" className="footer-col__link">
                  Send a message
                </Link>
              </li>
              <li>
                <a href={`mailto:${SITE.email}`} className="footer-col__link">
                  {SITE.email}
                </a>
              </li>
              <li>
                <a href={`tel:${SITE.phones[0].replace(/\s+/g, "")}`} className="footer-col__link">
                  {SITE.phones[0]}
                </a>
                {" / "}
                <a href={`tel:${SITE.phones[1].replace(/\s+/g, "")}`} className="footer-col__link">
                  {SITE.phones[1]}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>
            © {year} {SITE.name}. Prices in South African rand (ZAR).
          </span>
          <span className="site-footer__legal">
            <Link href="/info/privacy">Privacy</Link>
            <Link href="/info/terms">Terms</Link>
            <Link href="/info/cookies">Cookies</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
