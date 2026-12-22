import type { Metadata } from "next";
import { CartClient } from "@/components/cart-client";

export const metadata: Metadata = {
  title: "Your cart",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <div className="container">
      <header className="page-head">
        <p className="eyebrow">One of one pieces</p>
        <h1 className="page-title">Your cart</h1>
      </header>
      <CartClient />
    </div>
  );
}
