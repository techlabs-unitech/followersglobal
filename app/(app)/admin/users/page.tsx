import { supabaseServer } from "@/lib/supabase/server";
import { inr, day } from "@/lib/format";
import { adjustBalance, setRole } from "../actions";

export default async function AdminUsers() {
  const sb = await supabaseServer();
  const { data } = await sb.from("profiles").select("id,email,full_name,role,balance,created_at").order("created_at", { ascending: false }).limit(200);
  return (
    <div className="dash wide">
      <h1 className="pt">Users</h1>
      <p className="hint">Use a positive amount to add funds and a negative amount to deduct. Every change is logged as a transaction.</p>
      <div className="tw"><table>
        <thead><tr><th>Email</th><th>Joined</th><th>Balance</th><th>Adjust balance</th><th>Role</th></tr></thead>
        <tbody>{(data ?? []).map((u) => (
          <tr key={u.id}>
            <td>{u.email}</td><td>{day(u.created_at)}</td><td>{inr(u.balance)}</td>
            <td>
              <form action={adjustBalance} className="inl">
                <input type="hidden" name="id" value={u.id} />
                <input type="number" name="amount" step="0.01" placeholder="±₹" aria-label="Amount" required />
                <input type="text" name="note" placeholder="Note" aria-label="Note" />
                <button className="pill">Apply</button>
              </form>
            </td>
            <td>
              <form action={setRole} className="inl">
                <input type="hidden" name="id" value={u.id} />
                <select name="role" defaultValue={u.role} aria-label="Role"><option>user</option><option>admin</option></select>
                <button className="pill">Save</button>
              </form>
            </td>
          </tr>))}</tbody>
      </table></div>
    </div>
  );
}
