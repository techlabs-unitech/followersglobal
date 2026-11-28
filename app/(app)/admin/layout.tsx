import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <>
      <nav className="atabs" aria-label="Admin">
        {[["/admin", "Overview"], ["/admin/orders", "Orders"], ["/admin/services", "Services"], ["/admin/users", "Users"], ["/admin/tickets", "Tickets"], ["/admin/announcements", "Updates"]].map(([h, l]) => (
          <Link key={h} className="pill" href={h}>{l}</Link>))}
      </nav>
      {children}
    </>
  );
}
