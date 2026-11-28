import { supabaseServer } from "@/lib/supabase/server";
import { inr } from "@/lib/format";

export default async function AdminHome() {
  const sb = await supabaseServer();
  const [{ count: users }, { data: orders }] = await Promise.all([
    sb.from("profiles").select("*", { count: "exact", head: true }),
    sb.from("orders").select("status,charge"),
  ]);
  const list = orders ?? [];
  const count = (st: string) => list.filter((o) => o.status === st).length;
  const revenue = list.filter((o) => o.status !== "cancelled").reduce((a, o) => a + Number(o.charge), 0);
  const cards: [string, string | number][] = [
    ["Users", users ?? 0], ["Orders", list.length], ["Pending", count("pending")],
    ["In progress", count("processing")], ["Revenue", inr(revenue)],
  ];
  return (
    <div className="dash wide">
      <h1 className="pt">Admin overview</h1>
      <div className="stats">{cards.map(([l, v]) => (<div className="stat" key={l}><span className="hint">{l}</span><b>{v}</b></div>))}</div>
    </div>
  );
}
