import { supabaseServer } from "@/lib/supabase/server";
import { providerEnabled } from "@/lib/provider";
import { inr, day, STATUSES } from "@/lib/format";
import { PAGE, bounds, pageOf } from "@/lib/paging";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import Pager from "@/components/Pager";
import { retryForward, setOrderStatus, syncNow } from "../actions";

const COLS = "id,public_id,link,quantity,charge,refunded,status,created_at,profiles(email),services(platform_id,kind_name,tier_name),order_ops(provider_order_id,provider_status,error,note)";

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ page?: string; status?: string; q?: string }> }) {
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const [from, to] = bounds(page);
  const status = STATUSES.includes(sp.status ?? "") ? sp.status! : "";
  const q = (sp.q ?? "").replace(/[%_,()]/g, "").trim();
  const sb = await supabaseServer();
  let qb: any = sb.from("orders").select(COLS);
  if (status) qb = qb.eq("status", status);
  if (q) qb = qb.ilike("public_id", `%${q}%`);
  const { data } = await qb.order("created_at", { ascending: false }).range(from, to);
  const all = (data ?? []) as any[];
  const rows = all.slice(0, PAGE);
  const enabled = providerEnabled();
  const params: Record<string, string> = {};
  if (status) params.status = status;
  if (q) params.q = q;

  return (
    <div className="dash wide">
      <h1 className="pt">Orders</h1>
      <p className="hint">Cancelling refunds the customer. For “partial”, enter how many are remaining and the matching amount is refunded. Cancelled orders can’t be reopened.</p>
      <div className="inl" style={{ justifyContent: "space-between", flexWrap: "wrap", margin: "8px 0 12px" }}>
        <form className="inl">
          <select name="status" defaultValue={status} aria-label="Status filter"><option value="">All statuses</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
          <input type="text" name="q" defaultValue={q} placeholder="Order ID" aria-label="Order ID" />
          <button className="pill">Filter</button>
        </form>
        {enabled && <ActionForm action={syncNow} className="inl"><SubmitButton>Sync with provider</SubmitButton></ActionForm>}
      </div>
      <div className="tw"><table>
        <thead><tr><th>ID</th><th>Date</th><th>Customer</th><th>Service</th><th>Link</th><th>Qty</th><th>Charge</th><th>Provider</th><th>Status</th></tr></thead>
        <tbody>{rows.map((o) => {
          const ops = Array.isArray(o.order_ops) ? o.order_ops[0] : o.order_ops;
          const final = o.status === "cancelled";
          return (
            <tr key={o.id}>
              <td>{o.public_id}</td><td>{day(o.created_at)}</td><td>{o.profiles?.email}</td>
              <td>{o.services?.platform_id} {o.services?.kind_name} · {o.services?.tier_name}</td>
              <td>{o.link}</td><td>{o.quantity.toLocaleString("en-IN")}</td>
              <td>{inr(o.charge)}{Number(o.refunded) > 0 && <span className="hint"> (−{inr(o.refunded)})</span>}</td>
              <td>
                {ops?.provider_order_id ? <span className="hint">#{ops.provider_order_id} · {ops.provider_status}</span>
                  : <>{ops?.error && <span className="hint err">{ops.error}</span>}
                    {enabled && !final && <ActionForm action={retryForward} className="inl"><input type="hidden" name="id" value={o.id} /><SubmitButton>Send</SubmitButton></ActionForm>}</>}
              </td>
              <td>
                <ActionForm action={setOrderStatus} className="inl">
                  <input type="hidden" name="id" value={o.id} />
                  <select name="status" defaultValue={o.status} aria-label="Status" disabled={final}>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select>
                  <input type="number" name="remains" min={0} max={o.quantity} placeholder="Remains" aria-label="Remaining quantity (partial only)" disabled={final} />
                  <SubmitButton>Save</SubmitButton>
                </ActionForm>
              </td>
            </tr>);
        })}</tbody>
      </table></div>
      <Pager base="/admin/orders" page={page} more={all.length > PAGE} params={params} />
    </div>
  );
}
