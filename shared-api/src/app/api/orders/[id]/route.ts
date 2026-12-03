import crypto from "node:crypto";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { currentUser, hasRole } from "@/lib/auth";
import { updateCafeOrderStatus } from "@/lib/catalog-service";

function isValidBillingKey(request: Request): boolean {
  const expected = process.env.ZISTEA_BILLING_API_KEY;
  if (!expected) return false;
  const supplied = request.headers.get("x-billing-key") ?? "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const schema = z.object({
  status: z.enum(["pending", "accepted", "preparing", "billed", "cancelled"]),
  billingRef: z.string().max(80).optional(),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  const billingAuthed = isValidBillingKey(request);
  if (!billingAuthed && !hasRole(user, ["owner", "admin", "staff"])) {
    return fail("Authentication required.", 401);
  }
  try {
    const { id } = await context.params;
    const { status, billingRef } = await parseJson(request, schema);
    const actor = user ?? "BillingSoftware";
    return ok(updateCafeOrderStatus(id, status, actor, billingRef));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not update order.");
  }
}
