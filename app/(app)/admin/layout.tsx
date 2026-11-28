import Link from "next/link";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data } = await sb.from("profiles").select("role").eq("id", user.id).single();
  if (data?.role !== "admin") redirect("/order");
  return (
    <>
      <nav className="atabs" aria-label="Admin">
        {[["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/services", "Services"], ["/admin/users", "Users"]].map(([h, l]) => (
          <Link key={h} className="pill" href={h}>{l}</Link>))}
      </nav>
      {children}
    </>
  );
}
