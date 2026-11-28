import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { day } from "@/lib/format";

export const metadata: Metadata = { title: "Updates" };

export default async function Updates() {
  const sb = await supabaseServer();
  const { data } = await sb.from("announcements").select("id,title,body,created_at").eq("published", true).order("created_at", { ascending: false }).limit(50);
  const items = (data ?? []) as any[];
  return (
    <div className="dash">
      <h1 className="pt">Updates</h1>
      {items.length === 0 && <div className="fcard">No updates yet.</div>}
      {items.map((a) => (
        <article key={a.id} className="fcard" style={{ marginBottom: 12 }}>
          <div className="hint">{day(a.created_at)}</div>
          <h2 className="sh" style={{ margin: "4px 0 6px" }}>{a.title}</h2>
          <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{a.body}</p>
        </article>
      ))}
    </div>
  );
}
