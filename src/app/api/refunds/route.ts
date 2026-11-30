import { z } from "zod";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import { getDb } from "@/lib/db";
import { processRefund } from "@/lib/reservation-service";

export async function GET() {
  const guard = await requireRole(["owner", "admin"]);
  if ("response" in guard) return guard.response;
  const rows = getDb().prepare(
    `SELECT f.*, r.booking_ref, r.customer_name FROM refunds f
     JOIN reservations r ON r.id = f.reservation_id ORDER BY f.created_at DESC`,
  ).all();
  return ok(rows);
}

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin"]);
  if ("response" in guard) return guard.response;
  try {
    const { refundId } = await parseJson(request, z.object({ refundId: z.string().min(1) }));
    processRefund(refundId, guard.user);
    return ok({ processed: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Refund failed.");
  }
}
