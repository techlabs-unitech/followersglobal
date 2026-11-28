import type { Metadata } from "next";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { inr } from "@/lib/format";

export const metadata: Metadata = { title: "Price list" };

export default async function Prices() {
  const catalog = await getCatalog();
  return (
    <div className="dash wide">
      <h1 className="pt">Price list</h1>
      {Object.entries(catalog).map(([pid, P]) => (
        <section key={pid}>
          <h2 className="h2">{P.n}</h2>
          <div className="tw"><table>
            <thead><tr><th>Service</th><th>Level</th><th>Per 1,000</th><th>Min – max</th><th>Starts</th><th>Speed</th><th>Refill</th><th></th></tr></thead>
            <tbody>{Object.values(P.types).flatMap((K) => K.tiers.map((T) => (
              <tr key={T.id}>
                <td>{K.n}</td><td>{T.n}</td><td>{inr(T.p)}</td>
                <td>{T.min.toLocaleString("en-IN")} – {T.max.toLocaleString("en-IN")}</td>
                <td>{T.st}</td><td>{T.sp}</td><td>{T.rf ? `${T.rf} days` : "None"}</td>
                <td><Link className="pill" href={`/order?p=${pid}`}>Order</Link></td>
              </tr>)))}</tbody>
          </table></div>
        </section>
      ))}
    </div>
  );
}
