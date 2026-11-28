"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Msg = { t: string; ok?: boolean } | null;

export default function ProfileForms({ email, name }: { email: string; name: string }) {
  const router = useRouter();
  const [nm, setNm] = useState(name);
  const [m1, setM1] = useState<Msg>(null);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [m2, setM2] = useState<Msg>(null);

  async function saveName(e: React.FormEvent) {
    e.preventDefault();
    const { error } = await supabaseBrowser().rpc("update_my_profile", { p_name: nm });
    setM1(error ? { t: error.message } : { t: "Saved", ok: true });
    router.refresh();
  }
  async function savePw(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) { setM2({ t: "Use at least 8 characters." }); return; }
    if (pw !== pw2) { setM2({ t: "Passwords don’t match." }); return; }
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    if (error) { setM2({ t: error.message }); return; }
    setPw(""); setPw2("");
    setM2({ t: "Password updated", ok: true });
  }

  return (
    <div className="g2">
      <form className="fcard" onSubmit={saveName}>
        <h2 className="sh">Details</h2>
        <label className="f" htmlFor="pe">Email</label>
        <input id="pe" type="text" readOnly value={email} />
        <label className="f" htmlFor="pn">Name</label>
        <input id="pn" type="text" maxLength={80} value={nm} onChange={(e) => setNm(e.target.value)} />
        {m1 && <div className={`hint ${m1.ok ? "ok" : "err"}`} role="status">{m1.t}</div>}
        <button className="go">Save</button>
      </form>
      <form className="fcard" onSubmit={savePw}>
        <h2 className="sh">Change password</h2>
        <label className="f" htmlFor="p1">New password</label>
        <input id="p1" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <label className="f" htmlFor="p2">Confirm password</label>
        <input id="p2" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} />
        {m2 && <div className={`hint ${m2.ok ? "ok" : "err"}`} role="status">{m2.t}</div>}
        <button className="go">Update password</button>
      </form>
    </div>
  );
}
