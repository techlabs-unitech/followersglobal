import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "How to use" };

const FAQ = [
  ["How long until my order starts?", "Each service lists its typical start time on the Buy now and Price list pages. If nothing has moved after twice that time, open a ticket with your order ID."],
  ["What does refill mean?", "If the count drops within the refill window shown on the service, contact support with your order ID. Services marked “No refill” can’t be topped up."],
  ["Why must my profile or post be public?", "Delivery needs to see your profile or post. Keep it public until the order is complete."],
  ["Can I cancel an order?", "Orders that haven’t started can be cancelled by support, and the amount returns to your balance. Orders that have started can’t be reversed."],
  ["What happens if an order is only partly delivered?", "The undelivered part is refunded to your balance automatically."],
  ["Can I order the same link twice at once?", "Wait for the first order to finish. Two orders on one link at the same time can deliver wrongly."],
];

export default function Guide() {
  return (
    <div className="dash">
      <h1 className="pt">How to use</h1>
      <div className="fcard">
        <ol className="steps">
          <li><b>Add funds.</b> Check your balance on the <Link href="/wallet">Balance</Link> page. Contact support to add funds.</li>
          <li><b>Choose a service.</b> On <Link href="/order">Buy now</Link>, pick a platform, a category and a service level.</li>
          <li><b>Paste your link.</b> Use the full link and make sure the profile or post is public.</li>
          <li><b>Place the order.</b> The amount is taken from your balance. Track progress on <Link href="/orders">Orders</Link>.</li>
        </ol>
      </div>
      <h2 className="h2">Common questions</h2>
      <div className="fcard">
        {FAQ.map(([q, a]) => (<details key={q}><summary>{q}</summary><p>{a}</p></details>))}
      </div>
    </div>
  );
}
