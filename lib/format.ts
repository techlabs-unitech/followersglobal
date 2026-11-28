export const inr = (n: number | string) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const STATUSES = ["pending", "processing", "completed", "partial", "cancelled"];
export const STATUS_TAG: Record<string, string> = { pending: "", processing: "", completed: "good", partial: "bad", cancelled: "bad" };
export const day = (d: string) => new Date(d).toLocaleDateString("en-IN");
