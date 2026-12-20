import { db } from "../../../lib/catalog/db";
export const dynamic = "force-dynamic";
export async function GET() {
  if (!process.env.DATABASE_URL) return Response.json({ entries: [], offers: [] });
  try {
    const [entries, offers] = await Promise.all([
      db.catalogEntry.findMany(),
      db.merchantOffer.findMany({ where: { active: true } }),
    ]);
    return Response.json({ entries, offers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "数据库暂不可用" }, { status: 503 });
  }
}
