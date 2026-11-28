import { supabaseServer } from "@/lib/supabase/server";

export type Tier = { id: number; n: string; p: number; sp: string; st: string; rf: number; tags: string[]; min: number; max: number };
export type Kind = { n: string; unit: string; post: boolean; tip: string | null; tiers: Tier[] };
export type Platform = { n: string; re: string; ex: string; types: Record<string, Kind> };
export type Catalog = Record<string, Platform>;

export async function getCatalog(): Promise<Catalog> {
  const out: Catalog = {};
  try {
    const sb = await supabaseServer();
    const [{ data: pl }, { data: sv }] = await Promise.all([
      sb.from("platforms").select("*").eq("active", true).order("sort"),
      sb.from("services").select("*").eq("active", true).order("sort").order("price_per_1000"),
    ]);
    (pl ?? []).forEach((p) => { out[p.id] = { n: p.name, re: p.link_pattern, ex: p.example, types: {} }; });
    (sv ?? []).forEach((s) => {
      const P = out[s.platform_id];
      if (!P) return;
      const K = (P.types[s.kind_key] ??= { n: s.kind_name, unit: s.unit, post: s.requires_post, tip: null, tiers: [] });
      K.tip ??= s.tip;
      K.tiers.push({ id: s.id, n: s.tier_name, p: Number(s.price_per_1000), sp: s.speed, st: s.start_time, rf: s.refill_days, tags: s.tags ?? [], min: s.min_qty, max: s.max_qty });
    });
    Object.keys(out).forEach((k) => { if (!Object.keys(out[k].types).length) delete out[k]; });
  } catch (e) {
    console.error("getCatalog failed", e);
  }
  return out;
}

export const minPrice = (P: Platform) => Math.min(...Object.values(P.types).flatMap((t) => t.tiers.map((x) => x.p)));
