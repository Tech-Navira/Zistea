import { z } from "zod";
import QRCode from "qrcode";
import { fail, ok, parseJson, requireRole } from "@/lib/api";
import {
  createCategory,
  createCoupon,
  createMenuItem,
  deleteCategory,
  deleteMenuItem,
  getAdminCatalog,
  toggleCategory,
  toggleCoupon,
  updateMenuItem,
} from "@/lib/catalog-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  const qrText = new URL(request.url).searchParams.get("qr");
  if (qrText) {
    const dataUrl = await QRCode.toDataURL(qrText, {
      width: 320,
      margin: 2,
      color: { dark: "#101113", light: "#F5F2EA" },
    });
    return ok({ dataUrl });
  }
  return ok(getAdminCatalog());
}

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_item"),
    categoryId: z.string().min(1),
    name: z.string().min(1).max(120),
    price: z.coerce.number().nonnegative().max(100000),
    description: z.string().max(300).optional().nullable(),
    imageUrl: z.string().max(500).optional().nullable(),
    isVeg: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("create_category"),
    name: z.string().min(2).max(60),
  }),
  z.object({
    action: z.literal("create_coupon"),
    code: z.string().min(3).max(24),
    discountPercent: z.coerce.number().min(1).max(90),
    maxDiscount: z.coerce.number().min(1).max(50000),
    minOrder: z.coerce.number().min(0).max(50000),
  }),
]);

export async function POST(request: Request) {
  const guard = await requireRole(["owner", "admin"]);
  if ("response" in guard) return guard.response;
  try {
    const input = await parseJson(request, postSchema);
    if (input.action === "create_item") {
      return ok(createMenuItem(input, guard.user), 201);
    }
    if (input.action === "create_category") {
      return ok(createCategory(input.name, guard.user), 201);
    }
    return ok(createCoupon(input, guard.user), 201);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Catalog creation failed.");
  }
}

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("update_item"),
    id: z.string().min(1),
    categoryId: z.string().min(1).optional(),
    name: z.string().min(1).max(120).optional(),
    price: z.coerce.number().nonnegative().max(100000).optional(),
    description: z.string().max(300).optional().nullable(),
    imageUrl: z.string().max(500).optional().nullable(),
    isVeg: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("toggle_category"),
    id: z.string().min(1),
    isActive: z.boolean(),
  }),
  z.object({
    action: z.literal("toggle_coupon"),
    id: z.string().min(1),
    isActive: z.boolean(),
  }),
]);

export async function PATCH(request: Request) {
  const guard = await requireRole(["owner", "admin", "staff"]);
  if ("response" in guard) return guard.response;
  try {
    const input = await parseJson(request, patchSchema);
    if (input.action === "update_item") {
      return ok(updateMenuItem(input.id, input, guard.user));
    }
    if (input.action === "toggle_category") {
      return ok(toggleCategory(input.id, input.isActive, guard.user));
    }
    return ok(toggleCoupon(input.id, input.isActive, guard.user));
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Catalog update failed.");
  }
}

export async function DELETE(request: Request) {
  const guard = await requireRole(["owner", "admin"]);
  if ("response" in guard) return guard.response;
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const type = url.searchParams.get("type") ?? "item";
    if (!id) return fail("Missing id.");
    if (type === "category") {
      deleteCategory(id, guard.user);
      return ok({ deleted: true });
    }
    deleteMenuItem(id, guard.user);
    return ok({ deleted: true });
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Delete failed.");
  }
}
