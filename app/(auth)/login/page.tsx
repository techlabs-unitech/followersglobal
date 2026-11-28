"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = supabaseBrowser();
    const r = signup
      ? await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name } } })
      : await sb.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (r.error) return setMsg({ t: r.error.message });
    if (signup && !r.data.session) return setMsg({ t: "Check your email to confirm your account, then log in.", ok: true });
    const next = new URLSearchParams(location.search).get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/order");
    router.refresh();
  }

  return (
    <div className="authwrap">
      <div className="fcard auth">
        <Link className="logo" href="/">Boost<i>ly</i></Link>
        <h1>{signup ? "Create your account" : "Log in"}</h1>
        <form onSubmit={submit}>
          {signup && (<><label className="f" htmlFor="nm">Name</label>
            <input id="nm" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></>)}
          <label className="f" htmlFor="em">Email</label>
          <input id="em" type="text" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="f" htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete={signup ? "new-password" : "current-password"} minLength={6} required value={pw} onChange={(e) => setPw(e.target.value)} />
          {msg && <div className={`hint ${msg.ok ? "ok" : "err"}`} role="alert">{msg.t}</div>}
          <button className="go" disabled={busy}>{busy ? "Please wait…" : signup ? "Sign up" : "Log in"}</button>
        </form>
        <p className="hint"><button className="link" onClick={() => { setSignup(!signup); setMsg(null); }}>{signup ? "Have an account? Log in" : "New here? Create an account"}</button></p>
      </div>
    </div>
  );
}
