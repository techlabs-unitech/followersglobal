import type { Metadata } from "next";
import Link from "next/link";
import TicketForm from "@/components/TicketForm";
import { supabaseServer } from "@/lib/supabase/server";
import { day } from "@/lib/format";

export const metadata: Metadata = { title: "Contact us" };

export default async function Support() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from("tickets")
    .select("id,order_public_id,message,status,admin_reply,created_at")
    .eq("user_id", user!.id).order("created_at", { ascending: false }).limit(20);
  const tickets = (data ?? []) as any[];
  return (
    <div className="dash wide">
      <h1 className="pt">Contact us</h1>
      <p className="sub" style={{ marginBottom: 16 }}>Check the <Link href="/guide">guide</Link> first. Most answers about start time, refills and cancellations are there.</p>
      <div className="g2">
        <TicketForm userId={user!.id} />
        <div className="fcard">
          <h2 className="sh">Your tickets</h2>
          {tickets.length === 0 && <p className="hint">No tickets yet.</p>}
          {tickets.map((t) => (
            <div key={t.id} className="ticket">
              <div className="hint">{day(t.created_at)} · {t.order_public_id ? `Order ${t.order_public_id} · ` : ""}<span className={`tag ${t.status === "open" ? "bad" : "good"}`}>{t.status}</span></div>
              <p style={{ margin: "6px 0" }}>{t.message}</p>
              {t.admin_reply && <p className="reply"><b>Support:</b> {t.admin_reply}</p>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
