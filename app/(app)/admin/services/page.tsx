import { supabaseServer } from "@/lib/supabase/server";
import { saveService, addPlatform } from "../actions";

type Svc = Record<string, any>;
const I = (name: string, ph: string, v: unknown, type = "text", req = false) => (
  <input name={name} type={type} step={type === "number" ? "any" : undefined} defaultValue={(v as string) ?? ""} placeholder={ph} aria-label={ph} required={req} />
);

function Row({ s, platforms }: { s: Svc; platforms: Svc[] }) {
  return (
    <form action={saveService} className="svc">
      {s.id && <input type="hidden" name="id" value={s.id} />}
      <select name="platform_id" defaultValue={s.platform_id} aria-label="Platform">{platforms.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
      {I("kind_key", "Kind key, e.g. followers", s.kind_key, "text", true)}
      {I("kind_name", "Kind name", s.kind_name, "text", true)}
      {I("unit", "Unit", s.unit, "text", true)}
      {I("tier_name", "Level name", s.tier_name, "text", true)}
      {I("price_per_1000", "₹ per 1000", s.price_per_1000, "number", true)}
      {I("min_qty", "Min", s.min_qty, "number", true)}
      {I("max_qty", "Max", s.max_qty, "number", true)}
      {I("speed", "Speed", s.speed)}
      {I("start_time", "Start time", s.start_time)}
      {I("refill_days", "Refill days", s.refill_days ?? 0, "number")}
      {I("provider_service_id", "Provider service ID", s.provider_service_id)}
      <label className="chk"><input type="checkbox" name="requires_post" defaultChecked={s.requires_post} /> Post link</label>
      <label className="chk"><input type="checkbox" name="active" defaultChecked={s.active ?? true} /> Active</label>
      <button className="pill">{s.id ? "Save" : "Add service"}</button>
    </form>
  );
}

export default async function AdminServices() {
  const sb = await supabaseServer();
  const [{ data: platforms }, { data: services }] = await Promise.all([
    sb.from("platforms").select("*").order("sort"),
    sb.from("services").select("*").order("platform_id").order("kind_key").order("price_per_1000"),
  ]);
  const pl = platforms ?? [];
  return (
    <div className="dash wide">
      <h1 className="pt">Services</h1>
      <h2 className="h2">Add a platform</h2>
      <form action={addPlatform} className="svc">
        {I("id", "ID, e.g. spotify", "", "text", true)}{I("name", "Display name", "", "text", true)}
        {I("link_pattern", "Link pattern (regex)", "", "text", true)}{I("example", "Example link", "", "text", true)}
        {I("sort", "Order", 0, "number")}<button className="pill">Add platform</button>
      </form>
      {pl.length > 0 && (<><h2 className="h2">Add a service</h2><Row s={{ active: true }} platforms={pl} /></>)}
      <h2 className="h2">All services ({services?.length ?? 0})</h2>
      {(services ?? []).map((s) => <Row key={s.id} s={s} platforms={pl} />)}
    </div>
  );
}
