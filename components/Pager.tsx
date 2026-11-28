import Link from "next/link";

export default function Pager({ base, page, more, params = {} }: { base: string; page: number; more: boolean; params?: Record<string, string> }) {
  const href = (p: number) => `${base}?${new URLSearchParams({ ...params, page: String(p) })}`;
  if (page <= 1 && !more) return null;
  return (
    <div className="pager">
      {page > 1 && <Link className="pill" href={href(page - 1)}>← Newer</Link>}
      <span className="hint">Page {page}</span>
      {more && <Link className="pill" href={href(page + 1)}>Older →</Link>}
    </div>
  );
}
