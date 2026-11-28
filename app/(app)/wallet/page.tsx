import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { inr, day } from "@/lib/format";

export const metadata: Metadata = { title: "Balance" };

export default async function WalletPage() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: me }, { data: tx }] = await Promise.all([
    sb.from("profiles").select("balance").eq("id", user!.id).single(),
    sb.from("transactions").select("id,amount,kind,note,created_at").order("created_at", { ascending: false }).limit(100),
  ]);
  return (
    <div className="dash">
      <h1 className="pt">Balance</h1>
      <div className="stats"><div className="stat"><span className="hint">Available balance</span><b>{inr(me?.balance ?? 0)}</b></div></div>
      <p className="hint">Online top-up arrives with the payment gateway step. Until then, funds are added by an admin.</p>
      {tx?.length ? (
        <div className="tw"><table>
          <thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Amount</th></tr></thead>
          <tbody>{tx.map((x) => (
            <tr key={x.id}><td>{day(x.created_at)}</td><td>{x.kind}</td><td>{x.note}</td>
              <td className={x.amount > 0 ? "ok" : ""}>{x.amount > 0 ? "+" : ""}{inr(x.amount)}</td></tr>))}</tbody>
        </table></div>
      ) : <div className="fcard">No transactions yet.</div>}
    </div>
  );
}
