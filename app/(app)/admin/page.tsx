import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/format";

export default async function AdminHome() {
  const sb = await supabaseServer();
  const { data } = await sb.rpc("admin_stats");
  const st = (data ?? {}) as Record<string, number>;
  const cards: [string, string | number][] = [
    ["Users", st.users ?? 0], ["Orders", st.orders ?? 0], ["Pending", st.pending ?? 0], ["In progress", st.processing ?? 0],
    ["Open tickets", st.open_tickets ?? 0], ["Not sent to provider", st.send_errors ?? 0],
    ["Net revenue", inr(st.revenue ?? 0)], ["Revenue today", inr(st.today ?? 0)],
  ];
  return (
    <div className="dash wide">
      <h1 className="pt">Admin overview</h1>
      <div className="stats">{cards.map(([l, v]) => (<div className="stat" key={l}><span className="hint">{l}</span><b>{v}</b></div>))}</div>
      <p className="hint">Net revenue is charges minus refunds. “Not sent to provider” counts orders whose last send attempt failed. Retry them from Orders.</p>
    </div>
  );
}
