"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Printer, CheckCircle2, ChefHat, Receipt, XCircle } from "lucide-react";

type OrderItem = {
  itemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

type CafeOrder = {
  id: string;
  order_ref: string;
  table_id: string;
  table_label: string;
  customer_name: string | null;
  customer_mobile: string | null;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  coupon_code: string | null;
  status: "pending" | "accepted" | "preparing" | "billed" | "cancelled";
  notes: string | null;
  billing_ref: string | null;
  created_at: string;
};

export function AdminOrdersView() {
  const [orders, setOrders] = useState<CafeOrder[]>([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [printOrder, setPrintOrder] = useState<CafeOrder | null>(null);
  const [billingRefs, setBillingRefs] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/orders?status=${encodeURIComponent(filter)}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.ok) setOrders(json.data);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadOrders();
    const timer = setInterval(loadOrders, 15_000);
    return () => clearInterval(timer);
  }, [loadOrders]);

  async function updateStatus(order: CafeOrder, status: CafeOrder["status"]) {
    const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        billingRef: billingRefs[order.id] || undefined,
      }),
    });
    const json = await res.json();
    if (json.ok) {
      setOrders((prev) => prev.map((o) => (o.id === order.id ? json.data : o)));
    }
  }

  function printThermal(order: CafeOrder) {
    setPrintOrder(order);
    setTimeout(() => window.print(), 120);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(["all", "pending", "accepted", "preparing", "billed", "cancelled"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs uppercase tracking-wider transition ${
                  filter === st
                    ? "bg-gold text-ink font-semibold"
                    : "border border-white/10 text-white/60 hover:border-gold/50 hover:text-pearl"
                }`}
              >
                {st}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs text-white/75 hover:border-gold hover:text-gold"
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {loading && orders.length === 0 ? (
        <p className="text-sm text-white/50">Loading table orders...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-8 text-center text-sm text-white/50">
          No orders in this queue yet. Orders punched from Table QR menu will appear here &amp; sync to your billing API (`/api/orders`).
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-gold">
                      {order.order_ref}
                    </span>
                    <span className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 text-xs text-gold">
                      {order.table_label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-white/55">
                    {order.customer_name || "Walk-in / Table Guest"}
                    {order.customer_mobile ? ` · ${order.customer_mobile}` : ""}
                  </p>
                </div>
                <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] uppercase tracking-wider text-white/75">
                  {order.status}
                </span>
              </div>

              <div className="space-y-1.5 border-y border-white/[0.07] py-3 text-xs">
                {order.items.map((it, idx) => (
                  <div key={`${it.itemId}-${idx}`} className="flex justify-between text-white/80">
                    <span>
                      {it.quantity} × {it.name}
                    </span>
                    <span>₹{it.lineTotal}</span>
                  </div>
                ))}
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-300">
                    <span>Discount ({order.coupon_code})</span>
                    <span>-₹{order.discount}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 font-semibold text-pearl text-sm">
                  <span>Total</span>
                  <span>₹{order.total}</span>
                </div>
              </div>

              {order.notes && (
                <p className="text-xs text-amber-200/80">Note: {order.notes}</p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                {order.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(order, "accepted")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs text-emerald-200 hover:bg-emerald-500/30"
                  >
                    <CheckCircle2 size={13} /> Accept
                  </button>
                )}
                {(order.status === "pending" || order.status === "accepted") && (
                  <button
                    type="button"
                    onClick={() => updateStatus(order, "preparing")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 px-3 py-1.5 text-xs text-amber-200 hover:bg-amber-500/30"
                  >
                    <ChefHat size={13} /> Preparing
                  </button>
                )}
                {order.status !== "billed" && order.status !== "cancelled" && (
                  <>
                    <input
                      type="text"
                      placeholder="Bill # (optional)"
                      value={billingRefs[order.id] ?? order.billing_ref ?? ""}
                      onChange={(e) =>
                        setBillingRefs((prev) => ({ ...prev, [order.id]: e.target.value }))
                      }
                      className="w-28 rounded border border-white/10 bg-black/40 px-2 py-1 text-xs text-pearl"
                    />
                    <button
                      type="button"
                      onClick={() => updateStatus(order, "billed")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gold px-3 py-1.5 text-xs font-semibold text-ink"
                    >
                      <Receipt size={13} /> Mark Billed
                    </button>
                  </>
                )}
                {order.status !== "cancelled" && order.status !== "billed" && (
                  <button
                    type="button"
                    onClick={() => updateStatus(order, "cancelled")}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs text-red-300 hover:bg-red-500/15"
                  >
                    <XCircle size={13} /> Cancel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => printThermal(order)}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/80 hover:border-gold hover:text-gold"
                >
                  <Printer size={13} /> Thermal Slip
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Printable 80mm Thermal Slip */}
      {printOrder && (
        <div className="hidden print:block fixed inset-0 bg-white text-black p-4 font-mono text-xs max-w-[80mm] mx-auto">
          <div className="text-center border-b border-dashed border-black pb-2 mb-2">
            <p className="text-base font-bold">ZISTEA CAFE</p>
            <p>Pure Veg With Hygiene</p>
            <p>Order: {printOrder.order_ref}</p>
            <p>
              {printOrder.table_label} · {new Date(printOrder.created_at).toLocaleString()}
            </p>
          </div>
          <div className="space-y-1 border-b border-dashed border-black pb-2 mb-2">
            {printOrder.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {it.quantity}x {it.name}
                </span>
                <span>₹{it.lineTotal}</span>
              </div>
            ))}
          </div>
          {printOrder.discount > 0 && (
            <div className="flex justify-between">
              <span>Discount ({printOrder.coupon_code})</span>
              <span>-₹{printOrder.discount}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-sm">
            <span>TOTAL</span>
            <span>₹{printOrder.total}</span>
          </div>
          {printOrder.billing_ref && <p className="mt-1">Bill Ref: {printOrder.billing_ref}</p>}
          <p className="text-center mt-3">Thank you for visiting ZISTEA!</p>
        </div>
      )}
    </div>
  );
}
