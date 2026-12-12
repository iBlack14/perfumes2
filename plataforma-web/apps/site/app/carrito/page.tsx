import type { Metadata } from "next";
import { getSitePayload } from "@/lib/api";
import { CartView } from "@/components/cart-view";

export const metadata: Metadata = {
  title: "Carrito",
  description: "Revisa los productos que elegiste y continúa con tu pedido.",
  robots: { index: false, follow: false },
};

export default async function CartPage() {
  const { settings } = await getSitePayload();
  return <CartView settings={settings} />;
}
