"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [["/", "Home"], ["/order", "New order"], ["/orders", "My orders"], ["/wallet", "Wallet"], ["/prices", "Prices"], ["/support", "Support"]];

export default function Header() {
  const path = usePathname();
  return (
    <header className="hdr">
      <Link className="logo" href="/">Boost<i>ly</i></Link>
      <nav className="tabs" aria-label="Main">
        {links.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <Link className="pill" href="/login">Log in</Link>
    </header>
  );
}
