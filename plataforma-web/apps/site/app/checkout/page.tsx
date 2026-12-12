import type { Metadata } from "next";
import { getSitePayload } from "@/lib/api";
import { CheckoutView } from "@/components/checkout-view";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Completa tus datos para registrar tu pedido.",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const { settings } = await getSitePayload();
  return <CheckoutView settings={settings} />;
}
