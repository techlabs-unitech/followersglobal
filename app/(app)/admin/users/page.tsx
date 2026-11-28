import { supabaseServer } from "@/lib/supabase/server";
import { inr, day } from "@/lib/format";
import { PAGE, bounds, pageOf } from "@/lib/paging";
import ActionForm, { SubmitButton } from "@/components/ActionForm";
import Pager from "@/components/Pager";
import { adjustBalance, setRole } from "../actions";

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ page?: string; q?: string }> }) {
  const sp = await searchParams;
  const page = pageOf(sp.page);
  const [from, to] = bounds(page);
  const q = (sp.q ?? "").replace(/[%_,()]/g, "").trim();
  const sb = await supabaseServer();
  let qb: any = sb.from("profiles").select("id,email,full_name,role,balance,created_at");
  if (q) qb = qb.ilike("email", `%${q}%`);
  const { data } = await qb.order("created_at", { ascending: false }).range(from, to);
  const all = (data ?? []) as any[];
  const rows = all.slice(0, PAGE);
  return (
    <div className="dash wide">
      <h1 className="pt">Users</h1>
      <p className="hint">Use a positive amount to add funds and a negative amount to deduct. Every change is logged as a transaction with your admin ID.</p>
      <form className="inl" style={{ margin: "8px 0 12px" }}>
        <input type="text" name="q" defaultValue={q} placeholder="Search email" aria-label="Search email" />
        <button className="pill">Search</button>
      </form>
      <div className="tw"><table>
        <thead><tr><th>Email</th><th>Name</th><th>Joined</th><th>Balance</th><th>Adjust balance</th><th>Role</th></tr></thead>
        <tbody>{rows.map((u) => (
          <tr key={u.id}>
            <td>{u.email}</td><td>{u.full_name}</td><td>{day(u.created_at)}</td><td>{inr(u.balance)}</td>
            <td>
              <ActionForm action={adjustBalance} className="inl">
                <input type="hidden" name="id" value={u.id} />
                <input type="number" name="amount" step="0.01" placeholder="±₹" aria-label="Amount" required />
                <input type="text" name="note" placeholder="Note" aria-label="Note" />
                <SubmitButton>Apply</SubmitButton>
              </ActionForm>
            </td>
            <td>
              <ActionForm action={setRole} className="inl">
                <input type="hidden" name="id" value={u.id} />
                <select name="role" defaultValue={u.role} aria-label="Role"><option>user</option><option>admin</option></select>
                <SubmitButton>Save</SubmitButton>
              </ActionForm>
            </td>
          </tr>))}</tbody>
      </table></div>
      <Pager base="/admin/users" page={page} more={all.length > PAGE} params={q ? { q } : {}} />
    </div>
  );
}
