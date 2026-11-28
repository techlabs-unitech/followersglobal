import Link from "next/link";
import HeroScene from "@/components/HeroScene";
import { getCatalog, minPrice } from "@/lib/catalog";

const steps = [
  ["1. Pick a service", "Choose a platform, what to add, and a quality level."],
  ["2. Paste your link", "We check the link and quantity before you can pay."],
  ["3. Pay and track", "Pay from your wallet, then follow progress in Orders."],
];

export default async function Home() {
  const catalog = await getCatalog();
  return (
    <div className="page">
      <section className="hero">
        <HeroScene />
        <h1>Grow your social presence. Know the price before you pay.</h1>
        <p className="sub">Pick a platform, paste a link, and see speed, start time and refill terms for every option.</p>
        <div className="cta-row">
          <Link className="btn" href="/order">Start an order</Link>
          <Link className="btn ghost" href="/login">Log in</Link>
        </div>
      </section>
      <h2 className="h2">Choose a platform</h2>
      <div className="tiles">
        {Object.entries(catalog).map(([k, P]) => (
          <Link key={k} className="tile" href={`/order?p=${k}`}>
            <strong>{P.n}</strong>
            <span className="hint">From ₹{minPrice(P)} per 1,000</span>
          </Link>
        ))}
      </div>
      <h2 className="h2">How it works</h2>
      <div className="how">
        {steps.map(([t, d]) => (<div key={t} className="card"><h3>{t}</h3><p className="sub">{d}</p></div>))}
      </div>
    </div>
  );
}
