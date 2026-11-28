import type { Metadata } from "next";
import { supabaseServer } from "@/lib/supabase/server";
import { inr, day } from "@/lib/format";
import { PAGE, bounds, pageOf } from "@/lib/paging";
import Pager from "@/components/Pager";

export const metadata: Metadata = { title: "Balance" };

export default async function WalletPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageOf((await searchParams).page);
  const [from, to] = bounds(page);
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: me }, { data }] = await Promise.all([
    sb.from("profiles").select("balance").eq("id", user!.id).single(),
    sb.from("transactions").select("id,amount,kind,note,created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).range(from, to),
  ]);
  const all = (data ?? []) as any[];
  const tx = all.slice(0, PAGE);
  return (
    <div className="dash">
      <h1 className="pt">Balance</h1>
      <div className="stats"><div className="stat"><span className="hint">Available balance</span><b>{inr(me?.balance ?? 0)}</b></div></div>
      <p className="hint">To add funds, contact support. Online top-up is coming soon.</p>
      {tx.length ? (
        <div className="tw"><table>
          <thead><tr><th>Date</th><th>Type</th><th>Details</th><th>Amount</th></tr></thead>
          <tbody>{tx.map((x) => (
            <tr key={x.id}><td>{day(x.created_at)}</td><td>{x.kind}</td><td>{x.note}</td>
              <td className={x.amount > 0 ? "ok" : ""}>{x.amount > 0 ? "+" : ""}{inr(x.amount)}</td></tr>))}</tbody>
        </table></div>
      ) : <div className="fcard">No transactions yet.</div>}
      <Pager base="/wallet" page={page} more={all.length > PAGE} />
    </div>
  );
}
