"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { forwardOrder } from "@/lib/fulfil";

export type PlaceResult = { error: string } | { id: string; charge: number };

export async function placeOrder(service: number, link: string, qty: number): Promise<PlaceResult> {
  const sb = await supabaseServer();
  const { data, error } = await sb.rpc("place_order", { p_service: service, p_link: link, p_qty: qty });
  if (error || !data) return { error: error?.message ?? "Could not place the order" };
  try { await forwardOrder(data.id); } catch (e) { console.error("forwardOrder failed", e); }
  revalidatePath("/", "layout");
  return { id: data.public_id, charge: Number(data.charge) };
}
