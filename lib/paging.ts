export const PAGE = 50;
export const pageOf = (v?: string) => Math.max(1, Math.floor(Number(v)) || 1);
// Inclusive range for Supabase .range(). Fetches PAGE + 1 rows so the caller can tell if there is a next page.
export const bounds = (p: number) => [(p - 1) * PAGE, (p - 1) * PAGE + PAGE] as const;
