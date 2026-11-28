import { supabaseServer } from "@/lib/supabase/server";
import { day } from "@/lib/format";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import { replyTicket } from "../actions";

export default async function AdminTickets() {
  const sb = await supabaseServer();
  const { data } = await sb.from("tickets")
    .select("id,order_public_id,message,status,admin_reply,created_at,profiles(email)")
    .order("status", { ascending: false }).order("created_at", { ascending: false }).limit(100);
  const rows = (data ?? []) as any[];
  return (
    <div className="dash wide">
      <h1 className="pt">Tickets</h1>
      {rows.length === 0 && <div className="fcard">No tickets.</div>}
      {rows.map((t) => {
        const who = Array.isArray(t.profiles) ? t.profiles[0] : t.profiles;
        return (
          <div key={t.id} className="fcard" style={{ marginBottom: 12 }}>
            <div className="hint">{day(t.created_at)} · {who?.email} {t.order_public_id ? `· Order ${t.order_public_id}` : ""} · <span className={`tag ${t.status === "open" ? "bad" : "good"}`}>{t.status}</span></div>
            <p style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>{t.message}</p>
            <ActionForm action={replyTicket}>
              <input type="hidden" name="id" value={t.id} />
              <textarea name="reply" rows={3} placeholder="Reply to the customer" aria-label="Reply" defaultValue={t.admin_reply ?? ""} style={{ width: "100%", padding: 10, border: "1.5px solid var(--line)", borderRadius: 8, background: "var(--bg)", color: "var(--ink)", font: "inherit" }} />
              <div className="inl" style={{ marginTop: 8 }}>
                <label className="chk"><input type="checkbox" name="close" defaultChecked={t.status === "closed"} /> Mark as closed</label>
                <SubmitButton>Save reply</SubmitButton>
              </div>
            </ActionForm>
          </div>);
      })}
    </div>
  );
}
