"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "forgot";
const TITLE: Record<Mode, string> = { login: "Log in", signup: "Create your account", forgot: "Reset your password" };

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  useEffect(() => {
    if (new URLSearchParams(location.search).get("error") === "auth") setMsg({ t: "That link has expired. Please try again." });
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const sb = supabaseBrowser();
    const origin = location.origin;
    if (mode === "forgot") {
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: `${origin}/auth/callback?next=/profile` });
      setBusy(false);
      return setMsg(error ? { t: error.message } : { t: "If that email has an account, a reset link is on its way.", ok: true });
    }
    const r = mode === "signup"
      ? await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name }, emailRedirectTo: `${origin}/auth/callback` } })
      : await sb.auth.signInWithPassword({ email, password: pw });
    setBusy(false);
    if (r.error) return setMsg({ t: r.error.message });
    if (mode === "signup" && !r.data.session) return setMsg({ t: "Check your email to confirm your account, then log in.", ok: true });
    const next = new URLSearchParams(location.search).get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/order");
    router.refresh();
  }

  const go = (m: Mode) => { setMode(m); setMsg(null); };

  return (
    <div className="authwrap">
      <div className="fcard auth">
        <Link className="logo" href="/">Boost<i>ly</i></Link>
        <h1>{TITLE[mode]}</h1>
        <form onSubmit={submit}>
          {mode === "signup" && (<><label className="f" htmlFor="nm">Name</label>
            <input id="nm" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} /></>)}
          <label className="f" htmlFor="em">Email</label>
          <input id="em" type="text" inputMode="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          {mode !== "forgot" && (<><label className="f" htmlFor="pw">Password</label>
            <input id="pw" type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={mode === "signup" ? 8 : 1} required value={pw} onChange={(e) => setPw(e.target.value)} />
            {mode === "signup" && <div className="hint">At least 8 characters.</div>}</>)}
          {msg && <div className={`hint ${msg.ok ? "ok" : "err"}`} role="alert">{msg.t}</div>}
          <button className="go" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : mode === "signup" ? "Sign up" : "Send reset link"}</button>
        </form>
        <p className="hint">
          {mode !== "login" && <button className="link" onClick={() => go("login")}>Back to log in</button>}
          {mode === "login" && <><button className="link" onClick={() => go("signup")}>Create an account</button> · <button className="link" onClick={() => go("forgot")}>Forgot password?</button></>}
        </p>
      </div>
    </div>
  );
}
