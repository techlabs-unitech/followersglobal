import Shell from "@/components/Shell";
import { supabaseServer } from "@/lib/supabase/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  let info = null;
  if (user) {
    const { data } = await sb.from("profiles").select("email,balance,role").eq("id", user.id).single();
    info = data;
  }
  return <Shell user={info}>{children}</Shell>;
}
