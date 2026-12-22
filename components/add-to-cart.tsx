"use client";

import { formatZAR } from "@/lib/money";
import { ConfirmTag } from "./confirm-tag";
import { useCart } from "./cart-provider";

export interface AddToCartProduct {
  productId: string;
  slug: string;
  title: string;
  brand: string | null;
  priceCents: number;
  size: string | null;
  sizePending: boolean;
  category: string;
  stock: number;
  image: string | null;
}

export function AddToCart({ product }: { product: AddToCartProduct }) {
  const { addItem } = useCart();
  const soldOut = product.stock <= 0;
  const isBag = product.category === "bags";

  function onAdd() {
    if (soldOut) return;
    addItem({
      productId: product.productId,
      slug: product.slug,
      title: product.title,
      brand: product.brand,
      priceCents: product.priceCents,
      image: product.image,
      size: isBag ? null : product.size,
      maxQuantity: 1,
    });
  }

  return (
    <div className="pdp-actions">
      <div className="pdp-block">
        <p className="pdp-block__title">{isBag ? "Size" : "Size available"}</p>
        {isBag ? (
          <p className="stock-line">One size</p>
        ) : product.sizePending ? (
          <div className="notice notice--warn">
            <span>
              Size to be confirmed before purchase. <ConfirmTag />
            </span>
          </div>
        ) : (
          <div className="size-options" role="group" aria-label="Size">
            <button type="button" className="size-option" aria-pressed="true">
              {product.size}
            </button>
            <span className="field__hint" style={{ alignSelf: "center" }}>
              Only this size is available for this piece.
            </span>
          </div>
        )}
      </div>

      <p className="stock-line">
        <span className={soldOut ? "stock-dot stock-dot--out" : "stock-dot"} aria-hidden="true" />
        {soldOut ? "Sold. This piece has found a new home." : "In stock. One of one, only 1 available."}
      </p>

      <button type="button" className="btn btn-primary btn-block" onClick={onAdd} disabled={soldOut}>
        {soldOut ? "Sold" : `Add to cart · ${formatZAR(product.priceCents)}`}
      </button>
    </div>
  );
}
