import crypto from "node:crypto";
import { getDb, newId, transaction } from "./db";
import { logActivity } from "./auth";
import type { SessionUser } from "./types";

export interface MenuCategory {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: number;
  created_at: string;
}

export interface MenuItem {
  id: string;
  category_id: string;
  category_name?: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  is_veg: number;
  is_available: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface MenuCoupon {
  id: string;
  code: string;
  discount_percent: number;
  max_discount: number;
  min_order: number;
  is_active: number;
  created_at: string;
}

export type CafeOrderStatus = "pending" | "accepted" | "preparing" | "billed" | "cancelled";

export interface CafeOrderItem {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  extraCheese?: boolean;
  lineTotal: number;
}

export interface CafeOrder {
  id: string;
  order_ref: string;
  table_id: string;
  table_label: string;
  customer_name: string | null;
  customer_mobile: string | null;
  items_json: string;
  items: CafeOrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  coupon_code: string | null;
  status: CafeOrderStatus;
  notes: string | null;
  billing_ref: string | null;
  created_at: string;
  updated_at: string;
}

function makeOrderRef(db: ReturnType<typeof getDb>): string {
  for (let i = 0; i < 20; i += 1) {
    const ref = `ZOR-${crypto.randomInt(100000, 1000000)}`;
    const exists = db.prepare("SELECT 1 FROM cafe_orders WHERE order_ref = ?").get(ref);
    if (!exists) return ref;
  }
  throw new Error("Could not generate order reference.");
}

export function getPublicMenu() {
  const db = getDb();
  const categories = db
    .prepare("SELECT * FROM menu_categories WHERE is_active = 1 ORDER BY sort_order, name")
    .all() as unknown as MenuCategory[];
  const items = db
    .prepare(
      `SELECT m.*, c.name AS category_name
       FROM menu_items m
       JOIN menu_categories c ON c.id = m.category_id
       WHERE c.is_active = 1
       ORDER BY c.sort_order, m.sort_order, m.name`,
    )
    .all() as unknown as MenuItem[];
  const coupons = db
    .prepare("SELECT code, discount_percent, max_discount, min_order FROM menu_coupons WHERE is_active = 1 ORDER BY code")
    .all() as unknown as Array<Pick<MenuCoupon, "code" | "discount_percent" | "max_discount" | "min_order">>;
  const tables = db
    .prepare("SELECT id, label FROM tables WHERE is_active = 1 ORDER BY sort_order")
    .all() as unknown as Array<{ id: string; label: string }>;

  return { categories, items, coupons, tables };
}

export function getAdminCatalog() {
  const db = getDb();
  const categories = db
    .prepare("SELECT * FROM menu_categories ORDER BY sort_order, name")
    .all() as unknown as MenuCategory[];
  const items = db
    .prepare(
      `SELECT m.*, c.name AS category_name
       FROM menu_items m
       JOIN menu_categories c ON c.id = m.category_id
       ORDER BY c.sort_order, m.sort_order, m.name`,
    )
    .all() as unknown as MenuItem[];
  const coupons = db
    .prepare("SELECT * FROM menu_coupons ORDER BY created_at DESC")
    .all() as unknown as MenuCoupon[];
  const tables = db
    .prepare("SELECT id, label, sort_order, is_active FROM tables ORDER BY sort_order")
    .all() as unknown as Array<{ id: string; label: string; sort_order: number; is_active: number }>;

  return { categories, items, coupons, tables };
}

export function createMenuItem(
  input: {
    categoryId: string;
    name: string;
    price: number;
    description?: string | null;
    imageUrl?: string | null;
    isVeg?: boolean;
    isAvailable?: boolean;
  },
  actor: SessionUser,
): MenuItem {
  return transaction((db) => {
    const cat = db.prepare("SELECT id FROM menu_categories WHERE id = ?").get(input.categoryId);
    if (!cat) throw new Error("Category not found.");
    const now = new Date().toISOString();
    const id = newId("itm_");
    const maxOrder = (
      db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM menu_items WHERE category_id = ?").get(input.categoryId) as { m: number }
    ).m;
    db.prepare(
      `INSERT INTO menu_items (id, category_id, name, price, description, image_url, is_veg, is_available, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.categoryId,
      input.name.trim(),
      input.price,
      input.description?.trim() || null,
      input.imageUrl?.trim() || null,
      input.isVeg === false ? 0 : 1,
      input.isAvailable === false ? 0 : 1,
      maxOrder + 1,
      now,
      now,
    );
    logActivity("catalog.item_created", "menu_items", actor, id, { name: input.name, price: input.price });
    return db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id) as unknown as MenuItem;
  });
}

export function updateMenuItem(
  id: string,
  patch: {
    categoryId?: string;
    name?: string;
    price?: number;
    description?: string | null;
    imageUrl?: string | null;
    isVeg?: boolean;
    isAvailable?: boolean;
  },
  actor: SessionUser,
): MenuItem {
  return transaction((db) => {
    const existing = db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id) as unknown as MenuItem | undefined;
    if (!existing) throw new Error("Menu item not found.");
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE menu_items
       SET category_id = ?, name = ?, price = ?, description = ?, image_url = ?, is_veg = ?, is_available = ?, updated_at = ?
       WHERE id = ?`,
    ).run(
      patch.categoryId ?? existing.category_id,
      patch.name !== undefined ? patch.name.trim() : existing.name,
      patch.price !== undefined ? patch.price : existing.price,
      patch.description !== undefined ? patch.description?.trim() || null : existing.description,
      patch.imageUrl !== undefined ? patch.imageUrl?.trim() || null : existing.image_url,
      patch.isVeg !== undefined ? (patch.isVeg ? 1 : 0) : existing.is_veg,
      patch.isAvailable !== undefined ? (patch.isAvailable ? 1 : 0) : existing.is_available,
      now,
      id,
    );
    logActivity("catalog.item_updated", "menu_items", actor, id, patch);
    return db.prepare("SELECT * FROM menu_items WHERE id = ?").get(id) as unknown as MenuItem;
  });
}

export function deleteMenuItem(id: string, actor: SessionUser): void {
  transaction((db) => {
    const existing = db.prepare("SELECT id, name FROM menu_items WHERE id = ?").get(id) as { id: string; name: string } | undefined;
    if (!existing) throw new Error("Menu item not found.");
    db.prepare("DELETE FROM menu_items WHERE id = ?").run(id);
    logActivity("catalog.item_deleted", "menu_items", actor, id, { name: existing.name });
  });
}

export function createCategory(name: string, actor: SessionUser): MenuCategory {
  return transaction((db) => {
    const clean = name.trim();
    const slug = clean.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!slug) throw new Error("Invalid category name.");
    const exists = db.prepare("SELECT 1 FROM menu_categories WHERE slug = ?").get(slug);
    if (exists) throw new Error("Category already exists.");
    const maxOrder = (db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM menu_categories").get() as { m: number }).m;
    const id = newId("cat_");
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO menu_categories (id, name, slug, sort_order, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)",
    ).run(id, clean, slug, maxOrder + 1, now);
    logActivity("catalog.category_created", "menu_categories", actor, id, { name: clean });
    return db.prepare("SELECT * FROM menu_categories WHERE id = ?").get(id) as unknown as MenuCategory;
  });
}

export function toggleCategory(id: string, isActive: boolean, actor: SessionUser): MenuCategory {
  return transaction((db) => {
    const row = db.prepare("SELECT * FROM menu_categories WHERE id = ?").get(id) as unknown as MenuCategory | undefined;
    if (!row) throw new Error("Category not found.");
    db.prepare("UPDATE menu_categories SET is_active = ? WHERE id = ?").run(isActive ? 1 : 0, id);
    logActivity("catalog.category_toggled", "menu_categories", actor, id, { isActive });
    return db.prepare("SELECT * FROM menu_categories WHERE id = ?").get(id) as unknown as MenuCategory;
  });
}

export function deleteCategory(id: string, actor: SessionUser): void {
  transaction((db) => {
    const row = db.prepare("SELECT id, name FROM menu_categories WHERE id = ?").get(id) as { id: string; name: string } | undefined;
    if (!row) throw new Error("Category not found.");
    db.prepare("DELETE FROM menu_items WHERE category_id = ?").run(id);
    db.prepare("DELETE FROM menu_categories WHERE id = ?").run(id);
    logActivity("catalog.category_deleted", "menu_categories", actor, id, { name: row.name });
  });
}

export function createCoupon(
  input: { code: string; discountPercent: number; maxDiscount: number; minOrder: number },
  actor: SessionUser,
): MenuCoupon {
  return transaction((db) => {
    const code = input.code.trim().toUpperCase();
    const exists = db.prepare("SELECT 1 FROM menu_coupons WHERE code = ?").get(code);
    if (exists) throw new Error("Coupon code already exists.");
    const id = newId("cpn_");
    const now = new Date().toISOString();
    db.prepare(
      "INSERT INTO menu_coupons (id, code, discount_percent, max_discount, min_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
    ).run(id, code, input.discountPercent, input.maxDiscount, input.minOrder, now);
    logActivity("catalog.coupon_created", "menu_coupons", actor, id, { code });
    return db.prepare("SELECT * FROM menu_coupons WHERE id = ?").get(id) as unknown as MenuCoupon;
  });
}

export function toggleCoupon(id: string, isActive: boolean, actor: SessionUser): MenuCoupon {
  return transaction((db) => {
    const row = db.prepare("SELECT * FROM menu_coupons WHERE id = ?").get(id) as unknown as MenuCoupon | undefined;
    if (!row) throw new Error("Coupon not found.");
    db.prepare("UPDATE menu_coupons SET is_active = ? WHERE id = ?").run(isActive ? 1 : 0, id);
    logActivity("catalog.coupon_toggled", "menu_coupons", actor, id, { isActive });
    return db.prepare("SELECT * FROM menu_coupons WHERE id = ?").get(id) as unknown as MenuCoupon;
  });
}

export async function createCafeOrder(input: {
  tableId: string;
  customerName?: string;
  customerMobile?: string;
  couponCode?: string;
  notes?: string;
  items: Array<{ itemId: string; quantity: number; extraCheese?: boolean }>;
}): Promise<CafeOrder> {
  if (!input.items.length) throw new Error("Add at least one menu item to punch an order.");

  const order = transaction((db) => {
    const table = db
      .prepare("SELECT id, label FROM tables WHERE (id = ? OR LOWER(label) = LOWER(?)) AND is_active = 1")
      .get(input.tableId, input.tableId) as { id: string; label: string } | undefined;
    if (!table) throw new Error("Please select a valid active table.");

    const resolvedItems: CafeOrderItem[] = [];
    let subtotal = 0;

    for (const entry of input.items) {
      const qty = Math.max(1, Math.min(50, Math.floor(entry.quantity)));
      const item = db
        .prepare(
          `SELECT m.*, c.name AS category_name, c.is_active AS cat_active
           FROM menu_items m
           JOIN menu_categories c ON c.id = m.category_id
           WHERE m.id = ?`,
        )
        .get(entry.itemId) as (MenuItem & { cat_active: number }) | undefined;
      if (!item || item.cat_active !== 1) throw new Error("One of the selected items no longer exists.");
      if (item.is_available !== 1) throw new Error(`"${item.name}" is currently out of stock.`);

      const extraCheeseFee = entry.extraCheese && item.category_name?.toLowerCase() === "pizza" ? 30 : 0;
      const unitPrice = item.price + extraCheeseFee;
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      resolvedItems.push({
        itemId: item.id,
        name: entry.extraCheese && extraCheeseFee > 0 ? `${item.name} (+Extra Cheese)` : item.name,
        quantity: qty,
        unitPrice,
        extraCheese: extraCheeseFee > 0,
        lineTotal,
      });
    }

    let discount = 0;
    let appliedCoupon: string | null = null;
    if (input.couponCode?.trim()) {
      const code = input.couponCode.trim().toUpperCase();
      const coupon = db
        .prepare("SELECT * FROM menu_coupons WHERE code = ? AND is_active = 1")
        .get(code) as unknown as MenuCoupon | undefined;
      if (!coupon) throw new Error("Invalid or inactive coupon code.");
      if (subtotal < coupon.min_order) {
        throw new Error(`Coupon ${code} requires a minimum order of ₹${coupon.min_order}.`);
      }
      discount = Math.min(coupon.max_discount, Math.round((subtotal * coupon.discount_percent) / 100));
      appliedCoupon = code;
    }

    const total = Math.max(0, subtotal - discount);
    const id = newId("ord_");
    const orderRef = makeOrderRef(db);
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO cafe_orders
        (id, order_ref, table_id, table_label, customer_name, customer_mobile, items_json, subtotal, discount, total, coupon_code, status, notes, billing_ref, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, NULL, ?, ?)`,
    ).run(
      id,
      orderRef,
      table.id,
      table.label,
      input.customerName?.trim() || null,
      input.customerMobile?.trim() || null,
      JSON.stringify(resolvedItems),
      subtotal,
      discount,
      total,
      appliedCoupon,
      input.notes?.trim() || null,
      now,
      now,
    );

    logActivity("order.punched", "cafe_orders", input.customerName?.trim() || "Table Guest", id, {
      orderRef,
      table: table.label,
      total,
    });

    const row = db.prepare("SELECT * FROM cafe_orders WHERE id = ?").get(id) as unknown as Omit<CafeOrder, "items">;
    return { ...row, items: resolvedItems };
  });

  // Optional push webhook to external billing software (e.g., team's billing app)
  const webhookUrl = process.env.ZISTEA_BILLING_WEBHOOK_URL;
  if (webhookUrl) {
    fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.ZISTEA_BILLING_API_KEY
          ? { "x-billing-key": process.env.ZISTEA_BILLING_API_KEY }
          : {}),
      },
      body: JSON.stringify({ event: "order.created", order }),
    }).catch(() => {
      // Non-blocking: billing software can also poll GET /api/orders
    });
  }

  return order;
}

export function listCafeOrders(statusFilter?: string): CafeOrder[] {
  const db = getDb();
  const rows = (
    statusFilter && statusFilter !== "all"
      ? db.prepare("SELECT * FROM cafe_orders WHERE status = ? ORDER BY created_at DESC LIMIT 200").all(statusFilter)
      : db.prepare("SELECT * FROM cafe_orders ORDER BY created_at DESC LIMIT 200").all()
  ) as unknown as Array<Omit<CafeOrder, "items">>;

  return rows.map((row) => {
    let items: CafeOrderItem[] = [];
    try {
      items = JSON.parse(row.items_json) as CafeOrderItem[];
    } catch {
      items = [];
    }
    return { ...row, items };
  });
}

export function updateCafeOrderStatus(
  id: string,
  status: CafeOrderStatus,
  actor: SessionUser | string,
  billingRef?: string,
): CafeOrder {
  return transaction((db) => {
    const row = db.prepare("SELECT * FROM cafe_orders WHERE id = ?").get(id) as unknown as Omit<CafeOrder, "items"> | undefined;
    if (!row) throw new Error("Order not found.");
    const now = new Date().toISOString();
    db.prepare("UPDATE cafe_orders SET status = ?, billing_ref = COALESCE(?, billing_ref), updated_at = ? WHERE id = ?")
      .run(status, billingRef?.trim() || null, now, id);
    logActivity("order.status_updated", "cafe_orders", actor, id, { status, billingRef });
    const updated = db.prepare("SELECT * FROM cafe_orders WHERE id = ?").get(id) as unknown as Omit<CafeOrder, "items">;
    return { ...updated, items: JSON.parse(updated.items_json) as CafeOrderItem[] };
  });
}
