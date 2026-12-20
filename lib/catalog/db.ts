import { PrismaClient } from "@prisma/client";
import { timingSafeEqual } from "node:crypto";
const globalDb = globalThis as unknown as { catalogDb?: PrismaClient };
export const db = globalDb.catalogDb || new PrismaClient();
if (process.env.NODE_ENV !== "production") globalDb.catalogDb = db;
export function authorized(req: Request) {
  const expected = process.env.CATALOG_ADMIN_TOKEN;
  const actual = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!expected || !actual) return false;
  const a = Buffer.from(expected), b = Buffer.from(actual);
  return a.length === b.length && timingSafeEqual(a, b);
}
