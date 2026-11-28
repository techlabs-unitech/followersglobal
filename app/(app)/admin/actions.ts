"use server";
import { revalidatePath } from "next/cache";
import { supabaseServer } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import { forwardOrder, syncOrders } from "@/lib/fulfil";
import type { State } from "@/components/ActionForm";

const s = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const n = (fd: FormData, k: string) => Number(fd.get(k) || 0);
const fail = (m: string): State => ({ error: m });
const done = (m = "Saved"): State => ({ ok: m });
type Res = { error: { message: string } | null };
const check = (r: Res, msg?: string): State => (r.error ? fail(r.error.message) : done(msg));

export async function setOrderStatus(_: State, fd: FormData): Promise<State> {
  const sb = await supabaseServer();
  const remains = s(fd, "remains");
  const r = await sb.rpc("admin_set_order_status", {
    p_order: s(fd, "id"), p_status: s(fd, "status"), p_note: null, p_remains: remains === "" ? null : Number(remains),
  });
  revalidatePath("/admin", "layout");
  return check(r);
}

export async function retryForward(_: State, fd: FormData): Promise<State> {
  await requireAdmin();
  const r = await forwardOrder(s(fd, "id"));
  revalidatePath("/admin/orders");
  return r.ok ? done("Sent to provider") : fail(r.message ?? "Could not send");
}

export async function syncNow(_: State, __: FormData): Promise<State> {
  await requireAdmin();
  try {
    const r = await syncOrders();
    revalidatePath("/admin", "layout");
    return done(`Checked ${r.checked}, updated ${r.updated}`);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Sync failed");
  }
}

export async function adjustBalance(_: State, fd: FormData): Promise<State> {
  const sb = await supabaseServer();
  const r = await sb.rpc("admin_adjust_balance", { p_user: s(fd, "id"), p_amount: n(fd, "amount"), p_note: s(fd, "note") || null });
  revalidatePath("/admin", "layout");
  return check(r, "Balance updated");
}

export async function setRole(_: State, fd: FormData): Promise<State> {
  const sb = await supabaseServer();
  const r = await sb.rpc("admin_set_role", { p_user: s(fd, "id"), p_role: s(fd, "role") });
  revalidatePath("/admin/users");
  return check(r);
}

export async function saveService(_: State, fd: FormData): Promise<State> {
  const row = {
    platform_id: s(fd, "platform_id"), kind_key: s(fd, "kind_key"), kind_name: s(fd, "kind_name"), unit: s(fd, "unit"),
    tier_name: s(fd, "tier_name"), price_per_1000: n(fd, "price_per_1000"), min_qty: n(fd, "min_qty"), max_qty: n(fd, "max_qty"),
    speed: s(fd, "speed"), start_time: s(fd, "start_time"), refill_days: n(fd, "refill_days"),
    tags: s(fd, "tags").split(",").map((t) => t.trim()).filter(Boolean), tip: s(fd, "tip") || null,
    requires_post: fd.get("requires_post") === "on", active: fd.get("active") === "on",
  };
  if (row.min_qty < 1 || row.max_qty < row.min_qty) return fail("Min must be at least 1 and not above max.");
  if (row.price_per_1000 < 0) return fail("Price can’t be negative.");
  const sb = await supabaseServer();
  const id = s(fd, "id");
  let sid = Number(id);
  if (id) {
    const r = await sb.from("services").update(row).eq("id", id);
    if (r.error) return fail(r.error.message);
  } else {
    const r = await sb.from("services").insert(row).select("id").single();
    if (r.error) return fail(r.error.message);
    sid = r.data.id;
  }
  const pid = s(fd, "provider_service_id");
  const m = pid
    ? await sb.from("service_ops").upsert({ service_id: sid, provider_service_id: pid })
    : await sb.from("service_ops").delete().eq("service_id", sid);
  revalidatePath("/admin/services");
  revalidatePath("/order");
  return check(m, id ? "Saved" : "Service added");
}

export async function savePlatform(_: State, fd: FormData): Promise<State> {
  const id = s(fd, "id").toLowerCase();
  if (!/^[a-z0-9_-]+$/.test(id)) return fail("ID can use letters, numbers, dashes and underscores.");
  const pattern = s(fd, "link_pattern");
  try { new RegExp(pattern, "i"); } catch { return fail("The link pattern isn’t a valid regular expression."); }
  const sb = await supabaseServer();
  const r = await sb.from("platforms").upsert({
    id, name: s(fd, "name"), link_pattern: pattern, example: s(fd, "example"), sort: n(fd, "sort"), active: fd.get("active") === "on",
  });
  revalidatePath("/admin/services");
  revalidatePath("/order");
  return check(r);
}

export async function replyTicket(_: State, fd: FormData): Promise<State> {
  const sb = await supabaseServer();
  const r = await sb.from("tickets").update({ admin_reply: s(fd, "reply") || null, status: fd.get("close") === "on" ? "closed" : "open" }).eq("id", s(fd, "id"));
  revalidatePath("/admin/tickets");
  return check(r);
}

export async function saveAnnouncement(_: State, fd: FormData): Promise<State> {
  const row = { title: s(fd, "title"), body: s(fd, "body"), published: fd.get("published") === "on" };
  if (!row.title || !row.body) return fail("Add a title and a message.");
  const sb = await supabaseServer();
  const id = s(fd, "id");
  const r = id ? await sb.from("announcements").update(row).eq("id", id) : await sb.from("announcements").insert(row);
  revalidatePath("/admin/announcements");
  revalidatePath("/updates");
  return check(r, id ? "Saved" : "Posted");
}

export async function deleteAnnouncement(_: State, fd: FormData): Promise<State> {
  const sb = await supabaseServer();
  const r = await sb.from("announcements").delete().eq("id", s(fd, "id"));
  revalidatePath("/admin/announcements");
  revalidatePath("/updates");
  return check(r, "Deleted");
}
