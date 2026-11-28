import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { addOrder, mapStatus, providerEnabled, statuses } from "@/lib/provider";

// Sends one order to the provider. Never throws: failures are stored on the order for the admin to retry.
export async function forwardOrder(orderId: string): Promise<{ ok: boolean; message?: string }> {
  if (!providerEnabled()) return { ok: false, message: "Provider API is not configured" };
  const db = adminClient();
  const { data: o } = await db.from("orders").select("id,link,quantity,service_id").eq("id", orderId).single();
  if (!o) return { ok: false, message: "Order not found" };
  const { data: ops } = await db.from("order_ops").select("provider_order_id").eq("order_id", o.id).maybeSingle();
  if (ops?.provider_order_id) return { ok: true, message: "Already sent" };
  const { data: map } = await db.from("service_ops").select("provider_service_id").eq("service_id", o.service_id).maybeSingle();
  if (!map) return { ok: false, message: "No provider service ID is set for this service (manual fulfilment)" };
  try {
    const r = await addOrder(String(map.provider_service_id), o.link, o.quantity);
    if (r.error || !r.order) throw new Error(r.error ?? "Provider did not return an order id");
    await db.from("order_ops").upsert({
      order_id: o.id, provider_order_id: String(r.order), provider_status: "Pending", error: null, forwarded_at: new Date().toISOString(),
    });
    return { ok: true };
  } catch (e) {
    const message = e instanceof Error ? e.message : "Provider error";
    await db.from("order_ops").upsert({ order_id: o.id, error: message });
    return { ok: false, message };
  }
}

// Pulls statuses for open orders from the provider and applies them (including automatic refunds).
export async function syncOrders(): Promise<{ checked: number; updated: number }> {
  if (!providerEnabled()) return { checked: 0, updated: 0 };
  const db = adminClient();
  const { data } = await db.from("order_ops")
    .select("order_id,provider_order_id,orders!inner(status)")
    .not("provider_order_id", "is", null)
    .in("orders.status", ["pending", "processing"])
    .limit(500);
  const rows = (data ?? []) as unknown as { order_id: string; provider_order_id: string }[];
  let updated = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    try {
      const res = await statuses(chunk.map((r) => r.provider_order_id));
      for (const r of chunk) {
        const st = res[r.provider_order_id];
        if (!st || st.error || !st.status) continue;
        const { error } = await db.rpc("system_apply_provider_status", {
          p_order: r.order_id,
          p_status: mapStatus(st.status),
          p_provider_status: st.status,
          p_start: st.start_count !== undefined ? Number(st.start_count) || null : null,
          p_remains: st.remains !== undefined ? Number(st.remains) : null,
        });
        if (!error) updated++;
      }
    } catch (e) {
      console.error("syncOrders chunk failed", e);
    }
  }
  return { checked: rows.length, updated };
}
