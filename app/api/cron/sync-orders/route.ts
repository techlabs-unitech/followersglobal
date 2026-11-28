import { NextResponse } from "next/server";
import { syncOrders } from "@/lib/fulfil";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json(await syncOrders());
  } catch (e) {
    console.error("sync-orders failed", e);
    return NextResponse.json({ error: "Sync failed" }, { status: 500 });
  }
}
