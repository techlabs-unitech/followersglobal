"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Instagram, Youtube, Facebook, Twitter, Send } from "lucide-react";
import { supabaseBrowser } from "@/lib/supabase/client";
import type { Catalog } from "@/lib/catalog";

const BRAND: Record<string, { I: React.ElementType; c: string }> = {
  instagram: { I: Instagram, c: "#3f729b" }, youtube: { I: Youtube, c: "#e0452c" },
  facebook: { I: Facebook, c: "#3b5998" }, telegram: { I: Send, c: "#2a9fd8" }, x: { I: Twitter, c: "#1d9bf0" },
};

export default function OrderForm({ initial, catalog }: { initial: string; catalog: Catalog }) {
  const router = useRouter();
  const keys = Object.keys(catalog);
  const start = keys.includes(initial) ? initial : keys[0];
  const [p, setP] = useState(start);
  const [t, setT] = useState(Object.keys(catalog[start]?.types ?? {})[0]);
  const [i, setI] = useState(0);
  const [link, setLink] = useState("");
  const [qty, setQty] = useState(1000);
  const [done, setDone] = useState<{ id: string; amount: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!start) return <div className="dash"><h1 className="pt">Buy now</h1><div className="fcard">No services are available yet.</div></div>;

  const P = catalog[p], K = P.types[t], T = K.tiers[i];
  const linkOk = new RegExp(P.re, "i").test(link.trim());
  const qtyOk = qty >= T.min && qty <= T.max;
  const total = qtyOk ? Math.round((qty / 1000) * T.p * 100) / 100 : 0;
  const defQty = (x: { min: number; max: number }) => Math.min(Math.max(1000, x.min), x.max);
  const desc = `Starts: ${T.st}\nSpeed: ${T.sp}\nRefill: ${T.rf ? `${T.rf} days` : "None"}` +
    (T.tags.length ? `\nNotes: ${T.tags.join(", ")}` : "") + (K.tip ? `\n\n${K.tip}` : "");

  const pickPlatform = (np: string) => {
    const nt = Object.keys(catalog[np].types)[0];
    setP(np); setT(nt); setI(0); setQty(defQty(catalog[np].types[nt].tiers[0])); setLink(""); setDone(null); setErr(null);
  };
  const pickType = (nt: string) => { setT(nt); setI(0); setQty(defQty(P.types[nt].tiers[0])); };
  const pickTier = (n: number) => { setI(n); const x = K.tiers[n]; if (qty < x.min || qty > x.max) setQty(defQty(x)); };

  async function place() {
    setBusy(true); setErr(null); setDone(null);
    const { data, error } = await supabaseBrowser().rpc("place_order", { p_service: T.id, p_link: link.trim(), p_qty: qty });
    setBusy(false);
    if (error) return setErr(error.message);
    setDone({ id: data.public_id, amount: Number(data.charge) });
    setLink("");
    router.refresh(); // updates the balance in the top bar
  }

  return (
    <div className="dash">
      <h1 className="pt">Buy {P.n} {K.n}</h1>
      <div className="fcard">
        {done && (
          <div className="done" role="status">
            <h2>Order placed</h2>
            <p style={{ margin: "6px 0 0" }}>Order <b>{done.id}</b>. ₹{done.amount.toLocaleString("en-IN")} was taken from your balance. <Link href="/orders">View orders</Link></p>
          </div>
        )}
        <div className="plats" role="radiogroup" aria-label="Platform">
          {keys.map((k) => {
            const { I, c } = BRAND[k] ?? { I: Send, c: "#6558b8" };
            return (
              <button key={k} className="plat" style={{ background: c }} role="radio" aria-checked={k === p}
                aria-label={catalog[k].n} title={catalog[k].n} onClick={() => pickPlatform(k)}><I size={26} aria-hidden="true" /></button>
            );
          })}
        </div>

        <label className="f" htmlFor="cat">Category</label>
        <select id="cat" value={t} onChange={(e) => pickType(e.target.value)}>
          {Object.entries(P.types).map(([k, v]) => <option key={k} value={k}>{P.n} {v.n}</option>)}
        </select>

        <label className="f" htmlFor="svc">Service type – price per 1000</label>
        <select id="svc" value={i} onChange={(e) => pickTier(+e.target.value)}>
          {K.tiers.map((x, n) => (<option key={x.id} value={n}>{x.n} – ₹{x.p} {x.rf ? `[${x.rf}-day refill]` : "[No refill]"}</option>))}
        </select>

        <label className="f" htmlFor="link">Link</label>
        <input id="link" type="text" inputMode="url" autoComplete="off" placeholder={P.ex} value={link}
          className={link && !linkOk ? "invalid" : ""} onChange={(e) => setLink(e.target.value)} />
        {link && !linkOk && <div className="hint err">That doesn’t look like a {P.n} link. Example: {P.ex}</div>}

        <label className="f" htmlFor="qty">Quantity ({T.min.toLocaleString("en-IN")} – {T.max.toLocaleString("en-IN")})</label>
        <input id="qty" className="short" type="number" min={T.min} max={T.max} value={qty || ""} onChange={(e) => setQty(Math.floor(+e.target.value))} />
        {qty > 0 && !qtyOk && <div className="hint err">Enter between {T.min.toLocaleString("en-IN")} and {T.max.toLocaleString("en-IN")}.</div>}

        <label className="f" htmlFor="amt">Amount in INR</label>
        <input id="amt" className="short" type="text" readOnly value={total ? `₹${total.toLocaleString("en-IN")}` : "—"} />

        <label className="f" htmlFor="desc">Description</label>
        <textarea id="desc" readOnly rows={5} value={desc} />

        {err && <div className="hint err" role="alert">{err}{/nsufficient/.test(err) && <> · <Link href="/wallet">Check your balance</Link></>}</div>}
        <button className="go" disabled={!(linkOk && qtyOk) || busy} onClick={place}>{busy ? "Placing…" : "Place order"}</button>
      </div>
    </div>
  );
}
