import "server-only";

// Works with SMM panel "API v2" providers: POST key + action (add, orders).
const URL_ = process.env.PROVIDER_API_URL;
const KEY = process.env.PROVIDER_API_KEY;

export const providerEnabled = () => Boolean(URL_ && KEY);

async function call<T>(body: Record<string, string>): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(URL_!, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ key: KEY!, ...body }),
      signal: ctl.signal,
      cache: "no-store",
    });
    if (!r.ok) throw new Error(`Provider returned HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export type ProviderStatus = { status?: string; start_count?: string; remains?: string; error?: string };

export const addOrder = (service: string, link: string, quantity: number) =>
  call<{ order?: number | string; error?: string }>({ action: "add", service, link, quantity: String(quantity) });

export const statuses = (ids: string[]) =>
  call<Record<string, ProviderStatus | undefined>>({ action: "orders", orders: ids.join(",") });

export function mapStatus(s?: string): "pending" | "processing" | "completed" | "partial" | "cancelled" {
  switch ((s ?? "").toLowerCase()) {
    case "completed": return "completed";
    case "partial": return "partial";
    case "canceled": case "cancelled": case "refunded": return "cancelled";
    case "in progress": case "processing": return "processing";
    default: return "pending";
  }
}
