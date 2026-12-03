import crypto from "node:crypto";
import { z } from "zod";
import { fail, ok, parseJson } from "@/lib/api";
import { currentUser, hasRole } from "@/lib/auth";
import { createCafeOrder, listCafeOrders } from "@/lib/catalog-service";
import { checkRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function isValidBillingKey(request: Request): boolean {
  const expected = process.env.ZISTEA_BILLING_API_KEY;
  if (!expected) return false;
  const supplied = request.headers.get("x-billing-key") ?? "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  const user = await currentUser();
  const billingAuthed = isValidBillingKey(request);
  if (!billingAuthed && !hasRole(user, ["owner", "admin", "staff"])) {
    return fail("Authentication required.", 401);
  }
  const status = new URL(request.url).searchParams.get("status") ?? "all";
  return ok(listCafeOrders(status));
}

const createOrderSchema = z.object({
  tableId: z.string().min(1).max(40),
  customerName: z.string().max(80).optional(),
  customerMobile: z.string().max(15).optional(),
  couponCode: z.string().max(24).optional(),
  notes: z.string().max(300).optional(),
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(50),
        extraCheese: z.boolean().optional(),
      }),
    )
    .min(1)
    .max(40),
});

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit(request, "orders:create", 15, 60_000);
    if (rate.limited) {
      return fail(`Too many orders. Try again in ${rate.retryAfterSeconds}s.`, 429);
    }
    const body = await parseJson(request, createOrderSchema);
    const order = await createCafeOrder(body);
    return ok(order, 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Could not punch order.");
  }
}
