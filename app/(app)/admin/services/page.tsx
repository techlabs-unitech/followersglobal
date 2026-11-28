import { supabaseServer } from "@/lib/supabase/server";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { saveService, savePlatform } from "../actions";

type Row = Record<string, any>;
const I = (name: string, ph: string, v: unknown, type = "text", req = false) => (
  <input name={name} type={type} step={type === "number" ? "any" : undefined} defaultValue={(v as string) ?? ""} placeholder={ph} aria-label={ph} required={req} />
);

function ServiceRow({ s, platforms }: { s: Row; platforms: Row[] }) {
  return (
    <ActionForm action={saveService} className="svc">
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
      {I("tags", "Tags, comma separated", (s.tags ?? []).join(", "))}
      {I("tip", "Tip shown to customers", s.tip)}
      {I("provider_service_id", "Provider service ID (private)", s.provider_service_id)}
      <label className="chk"><input type="checkbox" name="requires_post" defaultChecked={s.requires_post} /> Post link</label>
      <label className="chk"><input type="checkbox" name="active" defaultChecked={s.active ?? true} /> Active</label>
      <SubmitButton>{s.id ? "Save" : "Add service"}</SubmitButton>
    </ActionForm>
  );
}

function PlatformRow({ p }: { p: Row }) {
  return (
    <ActionForm action={savePlatform} className="svc">
      {p.id ? <><input type="hidden" name="id" value={p.id} /><strong>{p.id}</strong></> : I("id", "ID, e.g. spotify", "", "text", true)}
      {I("name", "Display name", p.name, "text", true)}
      {I("link_pattern", "Link pattern (regex)", p.link_pattern, "text", true)}
      {I("example", "Example link", p.example, "text", true)}
      {I("sort", "Order", p.sort ?? 0, "number")}
      <label className="chk"><input type="checkbox" name="active" defaultChecked={p.active ?? true} /> Active</label>
      <SubmitButton>{p.id ? "Save" : "Add platform"}</SubmitButton>
    </ActionForm>
  );
}

export default async function AdminServices() {
  const sb = await supabaseServer();
  const [{ data: platforms }, { data: services }, { data: ops }] = await Promise.all([
    sb.from("platforms").select("*").order("sort"),
    sb.from("services").select("*").order("platform_id").order("kind_key").order("price_per_1000"),
    sb.from("service_ops").select("service_id,provider_service_id"),
  ]);
  const pl = (platforms ?? []) as Row[];
  const map = new Map<number, string>(((ops ?? []) as Row[]).map((o) => [o.service_id, o.provider_service_id]));
  return (
    <div className="dash wide">
      <h1 className="pt">Services</h1>
      <p className="hint">Price changes apply to new orders only. To retire a service, untick Active. Provider service IDs are private and never shown to customers.</p>
      <h2 className="h2">Platforms</h2>
      {pl.map((p) => <PlatformRow key={p.id} p={p} />)}
      <PlatformRow p={{}} />
      {pl.length > 0 && (<><h2 className="h2">Add a service</h2><ServiceRow s={{ active: true }} platforms={pl} /></>)}
      <h2 className="h2">All services ({services?.length ?? 0})</h2>
      {((services ?? []) as Row[]).map((s) => <ServiceRow key={s.id} s={{ ...s, provider_service_id: map.get(s.id) }} platforms={pl} />)}
    </div>
  );
}
