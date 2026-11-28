import { supabaseServer } from "@/lib/supabase/server";
import { inr, day, STATUSES } from "@/lib/format";
import { setOrderStatus } from "../actions";

export default async function AdminOrders() {
  const sb = await supabaseServer();
  const { data } = await sb.from("orders")
    .select("id,public_id,link,quantity,charge,status,created_at,profiles(email),services(platform_id,kind_name,tier_name,provider_service_id)")
    .order("created_at", { ascending: false }).limit(200);
  return (
    <div className="dash wide">
      <h1 className="pt">Orders</h1>
      <p className="hint">Cancelling an order refunds the customer automatically. Cancelled orders can’t be reopened.</p>
      <div className="tw"><table>
        <thead><tr><th>ID</th><th>Date</th><th>Customer</th><th>Service</th><th>Link</th><th>Qty</th><th>Charge</th><th>Status</th></tr></thead>
        <tbody>{((data ?? []) as any[]).map((o) => (
          <tr key={o.id}>
            <td>{o.public_id}</td><td>{day(o.created_at)}</td><td>{o.profiles?.email}</td>
            <td>{o.services?.platform_id} {o.services?.kind_name} · {o.services?.tier_name}</td>
            <td>{o.link}</td><td>{o.quantity.toLocaleString("en-IN")}</td><td>{inr(o.charge)}</td>
            <td>
              <form action={setOrderStatus} className="inl">
                <input type="hidden" name="id" value={o.id} />
                <select name="status" defaultValue={o.status} aria-label="Status" disabled={o.status === "cancelled"}>
                  {STATUSES.map((x) => <option key={x}>{x}</option>)}
                </select>
                <button className="pill" disabled={o.status === "cancelled"}>Save</button>
              </form>
            </td>
          </tr>))}</tbody>
      </table></div>
    </div>
  );
}
