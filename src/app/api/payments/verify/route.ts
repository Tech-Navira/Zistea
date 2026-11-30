import { z } from "zod";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import { verifyPayment } from "@/lib/reservation-service";

const schema = z.object({ paymentId: z.string().min(1), utr: z.string().max(30).optional() });

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  try {
    const input = await parseJson(request, schema);
    verifyPayment(input.paymentId, guard.user, input.utr);
    return ok({ verified: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Verification failed.");
  }
}
