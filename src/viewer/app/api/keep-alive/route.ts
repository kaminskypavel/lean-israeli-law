import { db } from "@/db/client";
import { law } from "@/db/schema";

// Turso's free plan archives a database after 10 days without queries. Vercel Cron calls
// this once a day with `Authorization: Bearer $CRON_SECRET`; it reads one real row.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const [row] = await db.select({ pageid: law.pageid }).from(law).limit(1);
  return Response.json({ ok: true, pageid: row?.pageid ?? null });
}
