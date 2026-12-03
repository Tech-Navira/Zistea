import { ok } from "@/lib/api";
import { getDb } from "@/lib/db";
import { runSchedulerTick } from "@/lib/reservation-service";

export const dynamic = "force-dynamic";

export async function GET() {
  getDb();
  const jobs = runSchedulerTick();
  return ok({ status: "healthy", service: "ZISTEA", jobs, time: new Date().toISOString() });
}
