import type { Metadata } from "next";
import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { inr, day, STATUS_TAG } from "@/lib/format";

export const metadata: Metadata = { title: "Orders" };

export default async function Orders() {
  const sb = await supabaseServer();
  const { data } = await sb.from("orders")
    .select("public_id,link,quantity,charge,status,created_at,services(platform_id,kind_name,tier_name)")
    .order("created_at", { ascending: false }).limit(100);
  return (
    <div className="dash wide">
      <h1 className="pt">Orders</h1>
      {data?.length ? (
        <div className="tw"><table>
          <thead><tr><th>ID</th><th>Date</th><th>Service</th><th>Link</th><th>Qty</th><th>Charge</th><th>Status</th></tr></thead>
          <tbody>{(data as any[]).map((o) => (
            <tr key={o.public_id}>
              <td>{o.public_id}</td><td>{day(o.created_at)}</td>
              <td>{o.services?.platform_id} {o.services?.kind_name} · {o.services?.tier_name}</td>
              <td>{o.link}</td><td>{o.quantity.toLocaleString("en-IN")}</td><td>{inr(o.charge)}</td>
              <td><span className={`tag ${STATUS_TAG[o.status]}`}>{o.status}</span></td>
            </tr>))}</tbody>
        </table></div>
      ) : <div className="fcard">No orders yet. <Link href="/order">Place your first order</Link></div>}
    </div>
  );
}
