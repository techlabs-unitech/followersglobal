"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function TicketForm({ userId }: { userId: string }) {
  const router = useRouter();
  const [order, setOrder] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) { setMsg({ t: "Describe the issue so we can help." }); return; }
    setBusy(true); setMsg(null);
    const { error } = await supabaseBrowser().from("tickets").insert({
      user_id: userId, order_public_id: order.trim() || null, message: message.trim(),
    });
    setBusy(false);
    if (error) { setMsg({ t: "Couldn’t send your ticket. Please try again." }); return; }
    setOrder(""); setMessage("");
    setMsg({ t: "Ticket sent. We’ll reply here.", ok: true });
    router.refresh();
  }

  return (
    <form className="fcard" onSubmit={submit}>
      <h2 className="sh">Open a ticket</h2>
      <label className="f" htmlFor="to">Order ID (optional)</label>
      <input id="to" type="text" maxLength={20} placeholder="e.g. BL7K2QX" value={order} onChange={(e) => setOrder(e.target.value)} />
      <label className="f" htmlFor="tm">What went wrong?</label>
      <textarea id="tm" rows={5} maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} />
      {msg && <div className={`hint ${msg.ok ? "ok" : "err"}`} role="status">{msg.t}</div>}
      <button className="go" disabled={busy}>{busy ? "Sending…" : "Send ticket"}</button>
    </form>
  );
}
