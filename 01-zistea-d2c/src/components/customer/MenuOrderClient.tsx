"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  Sparkles,
  Tag,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type MenuItem = {
  id: string;
  category_id: string;
  category_name: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  is_veg: number;
  is_available: number;
};

type Coupon = {
  code: string;
  discount_percent: number;
  max_discount: number;
  min_order: number;
};

type TableOption = {
  id: string;
  label: string;
};

type CartEntry = {
  item: MenuItem;
  quantity: number;
  extraCheese: boolean;
};

type ConfirmedOrder = {
  order_ref: string;
  table_label: string;
  total: number;
  status: string;
};

export function MenuOrderClient() {
  const searchParams = useSearchParams();
  const initialTableParam = searchParams.get("table") ?? "";

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [tables, setTables] = useState<TableOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCat, setSelectedCat] = useState("all");
  const [search, setSearch] = useState("");
  const [tableId, setTableId] = useState("");
  const [cart, setCart] = useState<Record<string, CartEntry>>({});
  const [couponCode, setCouponCode] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerMobile, setCustomerMobile] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    fetch("/api/menu", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!json.ok) throw new Error(json.error);
        setCategories(json.data.categories);
        setItems(json.data.items);
        setCoupons(json.data.coupons);
        setTables(json.data.tables);

        const matchTable = json.data.tables.find(
          (t: TableOption) =>
            t.id.toLowerCase() === initialTableParam.toLowerCase() ||
            t.label.toLowerCase() === initialTableParam.toLowerCase(),
        );
        setTableId(matchTable ? matchTable.id : json.data.tables[0]?.id ?? "table-1");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load menu."))
      .finally(() => setLoading(false));
  }, [initialTableParam]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = selectedCat === "all" || item.category_id === selectedCat;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category_name.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [items, selectedCat, search]);

  const cartList = useMemo(() => Object.values(cart), [cart]);
  const subtotal = useMemo(
    () =>
      cartList.reduce(
        (sum, entry) =>
          sum + (entry.item.price + (entry.extraCheese ? 30 : 0)) * entry.quantity,
        0,
      ),
    [cartList],
  );

  const matchedCoupon = useMemo(() => {
    const code = couponCode.trim().toUpperCase();
    if (!code) return null;
    return coupons.find((c) => c.code === code) ?? null;
  }, [couponCode, coupons]);

  const discount = useMemo(() => {
    if (!matchedCoupon || subtotal < matchedCoupon.min_order) return 0;
    return Math.min(
      matchedCoupon.max_discount,
      Math.round((subtotal * matchedCoupon.discount_percent) / 100),
    );
  }, [matchedCoupon, subtotal]);

  const total = Math.max(0, subtotal - discount);
  const totalCount = cartList.reduce((sum, e) => sum + e.quantity, 0);

  function addItem(item: MenuItem, extraCheese = false) {
    if (item.is_available !== 1) return;
    const key = `${item.id}:${extraCheese ? "cheese" : "std"}`;
    setCart((prev) => {
      const existing = prev[key];
      return {
        ...prev,
        [key]: {
          item,
          extraCheese,
          quantity: existing ? existing.quantity + 1 : 1,
        },
      };
    });
  }

  function updateQty(key: string, delta: number) {
    setCart((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      }
      return { ...prev, [key]: { ...existing, quantity: nextQty } };
    });
  }

  async function punchOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!cartList.length) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableId,
          customerName: customerName || undefined,
          customerMobile: customerMobile || undefined,
          couponCode: couponCode || undefined,
          notes: notes || undefined,
          items: cartList.map((entry) => ({
            itemId: entry.item.id,
            quantity: entry.quantity,
            extraCheese: entry.extraCheese,
          })),
        }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setConfirmed(json.data);
      setCart({});
      setNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not punch order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink pt-24 pb-28 text-pearl">
      <div className="container-x space-y-8">
        {/* Header Banner */}
        <div className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Pure Veg With Hygiene
            </div>
            <h1 className="mt-3 font-display text-4xl tracking-wide text-pearl sm:text-5xl">
              ZISTEA Table Menu
            </h1>
            <p className="mt-2 text-sm text-white/60">
              Select your items and punch your order directly to the kitchen &amp; billing desk.
            </p>
          </div>

          {/* Table Selector */}
          <div className="flex items-center gap-3 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3">
            <span className="text-xs uppercase tracking-wider text-gold">Your Table</span>
            <select
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
              className="rounded-lg border border-gold/30 bg-ink px-3 py-1.5 text-sm text-pearl focus:border-gold focus:outline-none"
            >
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Confirmed Order Banner */}
        {confirmed && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 text-emerald-400 shrink-0" size={22} />
              <div>
                <p className="font-display text-xl text-pearl">
                  Order Punched · {confirmed.order_ref}
                </p>
                <p className="text-xs text-white/70">
                  Sent to {confirmed.table_label} billing &amp; kitchen queue · Total ₹
                  {confirmed.total}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmed(null)}
              className="rounded-full border border-white/20 px-4 py-1.5 text-xs text-white/80 hover:border-gold hover:text-gold w-fit"
            >
              Order More Items
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200">
            {error}
          </div>
        )}

        {/* Active Coupons Strip */}
        {coupons.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/65">
            <Tag size={14} className="text-gold" />
            <span>Active Offers:</span>
            {coupons.map((c) => (
              <button
                key={c.code}
                type="button"
                onClick={() => setCouponCode(c.code)}
                className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-gold hover:bg-gold/20"
              >
                {c.code} ({c.discount_percent}% off above ₹{c.min_order})
              </button>
            ))}
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12 items-start">
          {/* Left: Menu Browser */}
          <div className="lg:col-span-8 space-y-6">
            {/* Search & Categories */}
            <div className="space-y-4">
              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Chai, Cold Coffee, Pizza, Momo, Maggie..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.03] py-3 pl-10 pr-4 text-sm text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
                />
              </div>

              <div className="flex gap-2 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => setSelectedCat("all")}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs uppercase tracking-wider transition ${
                    selectedCat === "all"
                      ? "bg-gold text-ink font-semibold"
                      : "border border-white/10 text-white/65 hover:border-gold/50"
                  }`}
                >
                  All ({items.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCat(cat.id)}
                    className={`shrink-0 rounded-full px-4 py-1.5 text-xs uppercase tracking-wider transition ${
                      selectedCat === cat.id
                        ? "bg-gold text-ink font-semibold"
                        : "border border-white/10 text-white/65 hover:border-gold/50"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Items Grid */}
            {loading ? (
              <p className="text-sm text-white/50">Loading ZISTEA menu...</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredItems.map((item) => {
                  const available = item.is_available === 1;
                  const isPizza = item.category_name.toLowerCase() === "pizza";
                  const stdQty = cart[`${item.id}:std`]?.quantity ?? 0;
                  return (
                    <div
                      key={item.id}
                      className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition ${
                        available
                          ? "border-white/[0.08] bg-white/[0.02] hover:border-gold/40"
                          : "border-white/[0.04] bg-white/[0.01] opacity-55"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border border-emerald-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            </span>
                            <h3 className="font-medium text-pearl">{item.name}</h3>
                          </div>
                          <p className="text-xs text-white/45">{item.category_name}</p>
                          {item.description && (
                            <p className="text-[11px] text-gold/80">{item.description}</p>
                          )}
                        </div>
                        <span className="font-display text-lg text-gold shrink-0">
                          ₹{item.price}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                        {!available ? (
                          <span className="text-xs text-red-300">Out of Stock</span>
                        ) : (
                          <>
                            {stdQty > 0 ? (
                              <div className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-gold/10 px-2 py-1">
                                <button
                                  type="button"
                                  onClick={() => updateQty(`${item.id}:std`, -1)}
                                  className="p-0.5 text-gold hover:text-pearl"
                                >
                                  <Minus size={13} />
                                </button>
                                <span className="text-xs font-semibold text-pearl px-1">
                                  {stdQty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(`${item.id}:std`, 1)}
                                  className="p-0.5 text-gold hover:text-pearl"
                                >
                                  <Plus size={13} />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addItem(item, false)}
                                className="inline-flex items-center gap-1 rounded-full border border-gold/60 px-3.5 py-1 text-xs font-medium text-gold hover:bg-gold hover:text-ink transition"
                              >
                                <Plus size={13} /> Add
                              </button>
                            )}

                            {isPizza && (
                              <button
                                type="button"
                                onClick={() => addItem(item, true)}
                                className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1 text-[11px] text-white/75 hover:border-gold hover:text-gold"
                              >
                                <Sparkles size={11} /> +Extra Cheese (₹30)
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Order Punch Cart */}
          <form
            onSubmit={punchOrder}
            className="lg:col-span-4 lg:sticky lg:top-24 rounded-2xl border border-gold/30 bg-[#0d0d0f] p-5 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag size={18} className="text-gold" />
                <h2 className="font-display text-xl text-pearl">Your Table Order</h2>
              </div>
              <span className="text-xs text-gold">{totalCount} items</span>
            </div>

            {cartList.length === 0 ? (
              <p className="py-6 text-center text-xs text-white/45">
                Tap &ldquo;Add&rdquo; on any item to build your table order.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {Object.entries(cart).map(([key, entry]) => {
                  const unit = entry.item.price + (entry.extraCheese ? 30 : 0);
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-2 text-xs border-b border-white/[0.05] pb-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-pearl">
                          {entry.item.name}
                          {entry.extraCheese ? " (+Cheese)" : ""}
                        </p>
                        <p className="text-white/45">₹{unit} each</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(key, -1)}
                          className="rounded border border-white/15 p-1 text-white/70 hover:border-gold"
                        >
                          <Minus size={11} />
                        </button>
                        <span className="w-5 text-center text-pearl">{entry.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(key, 1)}
                          className="rounded border border-white/15 p-1 text-white/70 hover:border-gold"
                        >
                          <Plus size={11} />
                        </button>
                      </div>
                      <span className="w-12 text-right font-medium text-gold">
                        ₹{unit * entry.quantity}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2.5 pt-2">
              <input
                type="text"
                placeholder="Your Name (optional)"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
              />
              <input
                type="tel"
                placeholder="Mobile Number (optional)"
                value={customerMobile}
                onChange={(e) => setCustomerMobile(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
              />
              <input
                type="text"
                placeholder="Coupon Code (e.g. ZISTEA10)"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs font-mono text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
              />
              <input
                type="text"
                placeholder="Cooking note (e.g. less spicy, extra hot)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
              />
            </div>

            <div className="space-y-1 border-t border-white/[0.08] pt-3 text-xs">
              <div className="flex justify-between text-white/65">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Coupon Discount</span>
                  <span>-₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 text-base font-semibold text-pearl">
                <span>Total</span>
                <span className="text-gold">₹{total}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={!cartList.length || submitting}
              className="w-full rounded-full bg-gold py-3 text-xs font-semibold uppercase tracking-[0.18em] text-ink transition hover:opacity-90 disabled:opacity-40"
            >
              {submitting ? "Sending Order..." : "Punch Order to Table"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
