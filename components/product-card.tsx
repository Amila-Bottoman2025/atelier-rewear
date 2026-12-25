import Link from "next/link";
import { categoryLabel } from "@/lib/config";
import { formatZAR } from "@/lib/money";
import type { Product } from "@/lib/types";
import { ProductImage } from "./product-image";

function altFor(product: Product, index: number): string {
  const lead = [product.brand, product.title].filter(Boolean).join(" ");
  return index === 0
    ? `${lead}, ${product.condition.toLowerCase()} condition, size ${product.size ?? "unstated"}, front view`
    : `${lead}, detail view ${index + 1}`;
}

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const soldOut = product.stock <= 0;
  const sizePending = product.confirm.includes("size") || !product.size;
  const sizeText = product.category === "bags" ? "One size" : sizePending ? "Size to confirm" : `Size ${product.size}`;
  const primary = product.images[0];
  const secondary = product.images[1];

  return (
    <article className={soldOut ? "card card--sold" : "card"}>
      <Link href={`/products/${product.slug}`} className="card__media" tabIndex={-1} aria-hidden="true">
        {primary ? (
          <>
            <ProductImage
              base={primary}
              alt={altFor(product, 0)}
              sizes="(min-width: 1100px) 23vw, (min-width: 720px) 31vw, 48vw"
              priority={priority}
              hideOnError
            />
            {secondary ? (
              <ProductImage
                base={secondary}
                alt=""
                sizes="(min-width: 1100px) 23vw, (min-width: 720px) 31vw, 48vw"
                className="card__img--alt"
                hideOnError
              />
            ) : null}
          </>
        ) : null}
        {soldOut ? <span className="card__flag">Sold</span> : null}
      </Link>
      <div className="card__body">
        <p className="card__ticket">
          <span className="card__code">{product.id}</span>
          <span aria-hidden="true">·</span>
          <span>{sizeText}</span>
          <span aria-hidden="true">·</span>
          <span>{product.condition}</span>
        </p>
        <h3 className="card__title">
          <Link href={`/products/${product.slug}`}>{product.title}</Link>
        </h3>
        <div className="card__meta">
          <span>{product.brand ?? "Brand to confirm"}</span>
          <span className="card__price">{formatZAR(product.priceCents)}</span>
        </div>
        <p className="sr-only">{categoryLabel(product.category)}</p>
      </div>
    </article>
  );
}
