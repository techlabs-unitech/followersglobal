import type { Metadata } from "next";
import OrderForm from "@/components/OrderForm";
import { getCatalog } from "@/lib/catalog";

export const metadata: Metadata = { title: "Buy now" };

export default async function OrderPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const { p } = await searchParams;
  const catalog = await getCatalog();
  return <OrderForm initial={p ?? "instagram"} catalog={catalog} />;
}
