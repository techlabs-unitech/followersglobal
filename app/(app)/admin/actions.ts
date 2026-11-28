"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";

const ok = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); };
const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => Number(fd.get(k) ?? 0);

export async function setOrderStatus(fd: FormData) {
  const sb = await supabaseServer();
  ok(await sb.rpc("admin_set_order_status", { p_order: s(fd, "id"), p_status: s(fd, "status"), p_note: null }));
  revalidatePath("/admin", "layout");
}

export async function adjustBalance(fd: FormData) {
  const amount = n(fd, "amount");
  if (!amount) return;
  const sb = await supabaseServer();
  ok(await sb.rpc("admin_adjust_balance", { p_user: s(fd, "id"), p_amount: amount, p_note: s(fd, "note") || null }));
  revalidatePath("/admin", "layout");
}

export async function setRole(fd: FormData) {
  const sb = await supabaseServer();
  ok(await sb.from("profiles").update({ role: s(fd, "role") }).eq("id", s(fd, "id")));
  revalidatePath("/admin/users");
}

export async function saveService(fd: FormData) {
  const row = {
    platform_id: s(fd, "platform_id"), kind_key: s(fd, "kind_key"), kind_name: s(fd, "kind_name"), unit: s(fd, "unit"),
    tier_name: s(fd, "tier_name"), price_per_1000: n(fd, "price_per_1000"), min_qty: n(fd, "min_qty"), max_qty: n(fd, "max_qty"),
    speed: s(fd, "speed"), start_time: s(fd, "start_time"), refill_days: n(fd, "refill_days"),
    provider_service_id: s(fd, "provider_service_id") || null,
    requires_post: fd.get("requires_post") === "on", active: fd.get("active") === "on",
  };
  const sb = await supabaseServer();
  const id = s(fd, "id");
  ok(id ? await sb.from("services").update(row).eq("id", id) : await sb.from("services").insert(row));
  revalidatePath("/admin/services");
}

export async function addPlatform(fd: FormData) {
  const sb = await supabaseServer();
  ok(await sb.from("platforms").insert({ id: s(fd, "id").toLowerCase(), name: s(fd, "name"), link_pattern: s(fd, "link_pattern"), example: s(fd, "example"), sort: n(fd, "sort") }));
  revalidatePath("/admin/services");
}
