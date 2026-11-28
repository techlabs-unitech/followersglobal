import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { inr, day, STATUS_TAG } from "@/lib/format";
import { PAGE, bounds, pageOf } from "@/lib/paging";
import Pager from "@/components/Pager";

export const metadata: Metadata = { title: "Orders" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageOf((await searchParams).page);
  const [from, to] = bounds(page);
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from("orders")
    .select("public_id,link,quantity,charge,refunded,status,created_at,services(platform_id,kind_name,tier_name)")
    .eq("user_id", user!.id)
    .order("created_at", { ascending: false }).range(from, to);
  const all = (data ?? []) as any[];
  const rows = all.slice(0, PAGE);
  return (
    <div className="dash wide">
      <h1 className="pt">Orders</h1>
      {rows.length ? (
        <div className="tw"><table>
          <thead><tr><th>ID</th><th>Date</th><th>Service</th><th>Link</th><th>Qty</th><th>Charge</th><th>Status</th></tr></thead>
          <tbody>{rows.map((o) => (
            <tr key={o.public_id}>
              <td>{o.public_id}</td><td>{day(o.created_at)}</td>
              <td>{o.services?.platform_id} {o.services?.kind_name} · {o.services?.tier_name}</td>
              <td>{o.link}</td><td>{o.quantity.toLocaleString("en-IN")}</td>
              <td>{inr(o.charge)}{Number(o.refunded) > 0 && <span className="hint"> ({inr(o.refunded)} refunded)</span>}</td>
              <td><span className={`tag ${STATUS_TAG[o.status]}`}>{o.status}</span></td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="fcard">No orders yet. <Link href="/order">Place your first order</Link></div>}
      <Pager base="/orders" page={page} more={all.length > PAGE} />
    </div>
  );
}
