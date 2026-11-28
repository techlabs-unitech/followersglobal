import type { Metadata } from "next";
import ProfileForms from "@/components/ProfileForms";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Profile" };

export default async function Profile() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  const { data } = await sb.from("profiles").select("email,full_name").eq("id", user!.id).single();
  return (
    <div className="dash wide">
      <h1 className="pt">Profile</h1>
      <ProfileForms email={data?.email ?? user!.email ?? ""} name={data?.full_name ?? ""} />
    </div>
  );
}
