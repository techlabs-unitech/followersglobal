"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Laptop, ShoppingCart, Settings, List, Newspaper, Share2, Circle, ChevronDown, Wallet, House, Shield } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";

type U = { email: string; balance: number; role: string } | null;
const sub = [["/profile", "Profile"], ["/orders", "Orders"], ["/wallet", "Balance"]];
const nav: [string, string, React.ElementType][] = [
  ["/order", "Buy now", ShoppingCart], ["/support", "Contact us", Settings], ["/prices", "Fastest services", List],
  ["/updates", "Updates", Newspaper], ["/guide", "How to use", Share2],
];

export default function Shell({ user, children }: { user: U; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [t, setT] = useState(false); // mobile: drawer open. desktop: sidebar hidden.
  const [acct, setAcct] = useState(true);
  useEffect(() => { if (matchMedia("(max-width:959px)").matches) setT(false); }, [path]);
  const cur = (h: string) => (path === h || path.startsWith(h + "/") ? "page" : undefined);
  const out = async () => { await supabaseBrowser().auth.signOut(); router.push("/login"); router.refresh(); };
  const items = user?.role === "admin" ? [...nav, ["/admin", "Admin", Shield] as [string, string, React.ElementType]] : nav;

  return (
    <div className={`shell${t ? " t" : ""}`}>
      <header className="top">
        <button className="ib" aria-label="Toggle menu" aria-expanded={t} onClick={() => setT(!t)}><Menu /></button>
        <Link className="tlogo" href="/">Boostly</Link>
        <span className="sp" />
        {user ? (
          <>
            <Link className="chip" href="/wallet"><Wallet size={16} /> {"₹" + Number(user.balance).toLocaleString("en-IN")}</Link>
            <span className="avatar" title={user.email}>{user.email.slice(0, 2).toUpperCase()}</span>
          </>
        ) : <Link className="chip" href="/login">Log in</Link>}
        <Link className="ib" href="/order" aria-label="New order"><ShoppingCart /></Link>
      </header>
      <nav className="side" aria-label="Dashboard">
        {user && (
          <>
            <button className="sl" aria-expanded={acct} onClick={() => setAcct(!acct)}>
              <Laptop size={18} /> My account <ChevronDown className="chev" size={18} />
            </button>
            {acct && (
              <div className="subs">
                {sub.map(([h, l]) => (<Link key={h} href={h} aria-current={cur(h)}><Circle size={16} /> {l}</Link>))}
                <button onClick={out}><Circle size={16} /> Log out</button>
              </div>
            )}
          </>
        )}
        {items.map(([h, l, I]) => (<Link key={h} className="sl" href={h} aria-current={cur(h)}><I size={18} /> {l}</Link>))}
        <Link className="sl" href="/"><House size={18} /> Back to home</Link>
      </nav>
      <div className="scrim" onClick={() => setT(false)} />
      <main className="content">{children}</main>
    </div>
  );
}
