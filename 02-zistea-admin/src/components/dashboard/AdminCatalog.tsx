"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LayoutGrid,
  Plus,
  Tag,
  TicketPercent,
  QrCode,
  Image as ImageIcon,
  Search,
  Check,
  X,
  Trash2,
  Printer,
  RefreshCw,
} from "lucide-react";

type Category = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  is_active: number;
};

type MenuItem = {
  id: string;
  category_id: string;
  category_name?: string;
  name: string;
  price: number;
  description: string | null;
  image_url: string | null;
  is_veg: number;
  is_available: number;
};

type Coupon = {
  id: string;
  code: string;
  discount_percent: number;
  max_discount: number;
  min_order: number;
  is_active: number;
};

type TableRow = {
  id: string;
  label: string;
  sort_order: number;
  is_active: number;
};

type TabId = "items" | "add" | "categories" | "coupons" | "qr" | "images";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3002").replace(/\/$/, "");

export function AdminCatalogView() {
  const [tab, setTab] = useState<TabId>("items");
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [tables, setTables] = useState<TableRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  // Filters & inline price editing
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});

  // Add Item form
  const [newItemName, setNewItemName] = useState("");
  const [newItemCat, setNewItemCat] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemImg, setNewItemImg] = useState("");

  // Add Category form
  const [newCatName, setNewCatName] = useState("");

  // Add Coupon form
  const [couponCode, setCouponCode] = useState("");
  const [couponPct, setCouponPct] = useState("10");
  const [couponMax, setCouponMax] = useState("100");
  const [couponMin, setCouponMin] = useState("199");

  // QR previews
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [d2cBase, setD2cBase] = useState(SITE_URL);

  // Image draft
  const [imgDrafts, setImgDrafts] = useState<Record<string, string>>({});

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/catalog", { cache: "no-store" });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error);
      setCategories(json.data.categories);
      setItems(json.data.items);
      setCoupons(json.data.coupons);
      setTables(json.data.tables);
      if (!newItemCat && json.data.categories[0]) {
        setNewItemCat(json.data.categories[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load catalog.");
    } finally {
      setLoading(false);
    }
  }, [newItemCat]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchCat = catFilter === "all" || item.category_id === catFilter;
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.category_name ?? "").toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [items, search, catFilter]);

  async function toggleStock(item: MenuItem) {
    setError("");
    setNotice("");
    const next = item.is_available !== 1;
    const res = await fetch("/api/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_item", id: item.id, isAvailable: next }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, is_available: next ? 1 : 0 } : row)),
    );
    setNotice(`${item.name} marked ${next ? "In Stock" : "Out of Stock"}.`);
  }

  async function savePrice(item: MenuItem) {
    const raw = priceDrafts[item.id];
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) {
      setError("Enter a valid price.");
      return;
    }
    setError("");
    const res = await fetch("/api/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_item", id: item.id, price: parsed }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setItems((prev) => prev.map((row) => (row.id === item.id ? { ...row, price: parsed } : row)));
    setPriceDrafts((prev) => {
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });
    setNotice(`Updated price for ${item.name} to ₹${parsed}.`);
  }

  async function removeItem(item: MenuItem) {
    const res = await fetch(`/api/catalog?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    setNotice(`Deleted ${item.name}.`);
  }

  async function handleCreateItem(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_item",
        categoryId: newItemCat,
        name: newItemName,
        price: Number(newItemPrice),
        description: newItemDesc || null,
        imageUrl: newItemImg || null,
        isVeg: true,
        isAvailable: true,
      }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setNewItemName("");
    setNewItemPrice("");
    setNewItemDesc("");
    setNewItemImg("");
    setNotice("New menu item added.");
    await loadCatalog();
    setTab("items");
  }

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "create_category", name: newCatName }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setNewCatName("");
    setNotice(`Category "${json.data.name}" created.`);
    await loadCatalog();
  }

  async function handleToggleCategory(cat: Category) {
    const next = cat.is_active !== 1;
    const res = await fetch("/api/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_category", id: cat.id, isActive: next }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setCategories((prev) =>
      prev.map((c) => (c.id === cat.id ? { ...c, is_active: next ? 1 : 0 } : c)),
    );
    setNotice(`${cat.name} ${next ? "enabled" : "disabled"}.`);
  }

  async function handleDeleteCategory(cat: Category) {
    setError("");
    setNotice("");
    const res = await fetch(`/api/catalog?type=category&id=${encodeURIComponent(cat.id)}`, {
      method: "DELETE",
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    setItems((prev) => prev.filter((item) => item.category_id !== cat.id));
    setNotice(`Deleted category "${cat.name}".`);
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_coupon",
        code: couponCode,
        discountPercent: Number(couponPct),
        maxDiscount: Number(couponMax),
        minOrder: Number(couponMin),
      }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setCouponCode("");
    setNotice(`Coupon ${json.data.code} created.`);
    await loadCatalog();
  }

  async function handleToggleCoupon(c: Coupon) {
    const next = c.is_active !== 1;
    const res = await fetch("/api/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_coupon", id: c.id, isActive: next }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setCoupons((prev) =>
      prev.map((row) => (row.id === c.id ? { ...row, is_active: next ? 1 : 0 } : row)),
    );
  }

  async function generateTableQRs() {
    const nextMap: Record<string, string> = {};
    for (const t of tables) {
      const targetUrl = `${d2cBase.replace(/\/$/, "")}/menu?table=${encodeURIComponent(t.id)}`;
      const res = await fetch(`/api/catalog?qr=${encodeURIComponent(targetUrl)}`);
      const json = await res.json();
      if (json.ok) nextMap[t.id] = json.data.dataUrl;
    }
    setQrMap(nextMap);
  }

  useEffect(() => {
    if (tab === "qr" && tables.length > 0 && Object.keys(qrMap).length === 0) {
      generateTableQRs();
    }
  });

  async function saveImageUrl(item: MenuItem) {
    const url = imgDrafts[item.id] ?? item.image_url ?? "";
    const res = await fetch("/api/catalog", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_item", id: item.id, imageUrl: url || null }),
    });
    const json = await res.json();
    if (!json.ok) {
      setError(json.error);
      return;
    }
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, image_url: url || null } : row)),
    );
    setNotice(`Image updated for ${item.name}.`);
  }

  const cards: Array<{ id: TabId; title: string; desc: string; icon: typeof LayoutGrid; count?: string }> = [
    {
      id: "items",
      title: "Menu Items",
      desc: "List, search, filter, edit rates & toggle stock",
      icon: LayoutGrid,
      count: `${items.length} items`,
    },
    {
      id: "add",
      title: "Add Item",
      desc: "Create new cafe item with category & pricing",
      icon: Plus,
    },
    {
      id: "categories",
      title: "Categories",
      desc: "Enable, disable or add menu categories",
      icon: Tag,
      count: `${categories.length} groups`,
    },
    {
      id: "coupons",
      title: "Coupons & Offers",
      desc: "Create promo codes, % discounts & minimums",
      icon: TicketPercent,
      count: `${coupons.length} active`,
    },
    {
      id: "qr",
      title: "Table QR Codes",
      desc: "Generate & print scan-to-order QR for tables",
      icon: QrCode,
      count: `${tables.length} tables`,
    },
    {
      id: "images",
      title: "Item Images",
      desc: "Set or update menu item photo URLs",
      icon: ImageIcon,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 6-Card Catalog Management Hub */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const active = tab === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setTab(c.id)}
              className={`flex items-start gap-4 rounded-xl border p-5 text-left transition ${
                active
                  ? "border-gold/70 bg-gold/10"
                  : "border-white/[0.08] bg-white/[0.02] hover:border-gold/40 hover:bg-white/[0.04]"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold/10 text-gold">
                <c.icon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-lg text-pearl">{c.title}</p>
                  {c.count && (
                    <span className="text-[11px] uppercase tracking-wider text-gold/80">
                      {c.count}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-white/55">{c.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {/* TAB 1: MENU ITEMS */}
      {tab === "items" && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search chai, pizza, momo, burger..."
                className="w-full rounded-lg border border-white/10 bg-black/40 py-2.5 pl-9 pr-3 text-sm text-pearl placeholder:text-white/35 focus:border-gold focus:outline-none"
              />
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
            >
              <option value="all">All Categories ({items.length})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadCatalog}
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2.5 text-xs text-white/75 hover:border-gold hover:text-gold"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-white/50">Loading menu catalog...</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-white/45">
                    <th className="py-3 pr-4">Item</th>
                    <th className="py-3 pr-4">Category</th>
                    <th className="py-3 pr-4">Rate (₹)</th>
                    <th className="py-3 pr-4">Stock Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {filteredItems.map((item) => {
                    const draft = priceDrafts[item.id];
                    const available = item.is_available === 1;
                    return (
                      <tr key={item.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-2">
                            <span
                              title="Pure Veg"
                              className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-emerald-400"
                            >
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            </span>
                            <div>
                              <p className="font-medium text-pearl">{item.name}</p>
                              {item.description && (
                                <p className="text-xs text-white/45">{item.description}</p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 text-xs text-white/65">{item.category_name}</td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0}
                              value={draft !== undefined ? draft : String(item.price)}
                              onChange={(e) =>
                                setPriceDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                              }
                              className="w-20 rounded border border-white/10 bg-black/50 px-2 py-1 text-xs text-pearl focus:border-gold focus:outline-none"
                            />
                            {draft !== undefined && draft !== String(item.price) && (
                              <button
                                type="button"
                                onClick={() => savePrice(item)}
                                className="rounded bg-gold px-2 py-1 text-[11px] font-medium text-ink"
                              >
                                Save
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <button
                            type="button"
                            onClick={() => toggleStock(item)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition ${
                              available
                                ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                : "border border-red-500/40 bg-red-500/15 text-red-300 hover:bg-red-500/25"
                            }`}
                          >
                            {available ? <Check size={12} /> : <X size={12} />}
                            {available ? "In Stock" : "Out of Stock"}
                          </button>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => removeItem(item)}
                            title="Delete item"
                            className="rounded p-1.5 text-white/40 hover:bg-red-500/15 hover:text-red-300"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ADD ITEM */}
      {tab === "add" && (
        <form
          onSubmit={handleCreateItem}
          className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-xl text-pearl">Add New Menu Item</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-xs text-white/70">
              <span>Item Name</span>
              <input
                type="text"
                required
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="e.g. Kulhad Special Chai"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
              />
            </label>
            <label className="space-y-1.5 text-xs text-white/70">
              <span>Category</span>
              <select
                value={newItemCat}
                onChange={(e) => setNewItemCat(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1.5 text-xs text-white/70">
              <span>Rate (₹)</span>
              <input
                type="number"
                required
                min={0}
                value={newItemPrice}
                onChange={(e) => setNewItemPrice(e.target.value)}
                placeholder="49"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
              />
            </label>
            <label className="space-y-1.5 text-xs text-white/70">
              <span>Image URL (Optional)</span>
              <input
                type="text"
                value={newItemImg}
                onChange={(e) => setNewItemImg(e.target.value)}
                placeholder="/images/zistea/craft.webp"
                className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
              />
            </label>
          </div>
          <label className="block space-y-1.5 text-xs text-white/70">
            <span>Note / Description (Optional)</span>
            <input
              type="text"
              value={newItemDesc}
              onChange={(e) => setNewItemDesc(e.target.value)}
              placeholder="e.g. Served hot in clay kulhad"
              className="w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
            />
          </label>
          <button
            type="submit"
            className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:opacity-90"
          >
            Add Item to Menu
          </button>
        </form>
      )}

      {/* TAB 3: CATEGORIES */}
      {tab === "categories" && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-5">
          <form onSubmit={handleCreateCategory} className="flex flex-wrap gap-3">
            <input
              type="text"
              required
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name (e.g. Combos)"
              className="flex-1 min-w-[220px] rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-pearl focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-gold px-5 py-2.5 text-sm font-semibold text-ink"
            >
              Add Category
            </button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => {
              const active = c.is_active === 1;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-black/30 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-pearl">{c.name}</p>
                    <p className="text-xs text-white/40">/{c.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCategory(c)}
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        active
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                          : "bg-red-500/15 text-red-300 border border-red-500/30"
                      }`}
                    >
                      {active ? "Active" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(c)}
                      title="Delete category"
                      className="rounded p-1.5 text-white/40 hover:bg-red-500/15 hover:text-red-300"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: COUPONS */}
      {tab === "coupons" && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-5">
          <form onSubmit={handleCreateCoupon} className="grid gap-3 sm:grid-cols-5">
            <input
              type="text"
              required
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              placeholder="CODE (e.g. CHAI20)"
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-pearl"
            />
            <input
              type="number"
              required
              min={1}
              max={90}
              value={couponPct}
              onChange={(e) => setCouponPct(e.target.value)}
              placeholder="% Off"
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-pearl"
            />
            <input
              type="number"
              required
              min={1}
              value={couponMax}
              onChange={(e) => setCouponMax(e.target.value)}
              placeholder="Max ₹"
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-pearl"
            />
            <input
              type="number"
              required
              min={0}
              value={couponMin}
              onChange={(e) => setCouponMin(e.target.value)}
              placeholder="Min Order ₹"
              className="rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-pearl"
            />
            <button
              type="submit"
              className="rounded-lg bg-gold px-4 py-2 text-sm font-semibold text-ink"
            >
              Create Coupon
            </button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {coupons.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-black/30 p-4"
              >
                <div>
                  <p className="font-mono text-base font-semibold text-gold">{c.code}</p>
                  <p className="text-xs text-white/55">
                    {c.discount_percent}% off · Max ₹{c.max_discount} · Min ₹{c.min_order}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleCoupon(c)}
                  className={`rounded-full px-3 py-1 text-xs ${
                    c.is_active === 1
                      ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      : "bg-white/10 text-white/50"
                  }`}
                >
                  {c.is_active === 1 ? "Active" : "Paused"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: TABLE QR CODES */}
      {tab === "qr" && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <span className="text-xs text-white/60">Customer Menu Base URL:</span>
              <input
                type="url"
                value={d2cBase}
                onChange={(e) => setD2cBase(e.target.value)}
                className="min-w-[260px] rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-xs text-pearl"
              />
              <button
                type="button"
                onClick={generateTableQRs}
                className="rounded-lg bg-gold px-4 py-2 text-xs font-semibold text-ink"
              >
                Regenerate QRs
              </button>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-lg border border-gold/40 px-4 py-2 text-xs text-gold hover:bg-gold/10"
            >
              <Printer size={14} /> Print Table QRs
            </button>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((t) => (
              <div
                key={t.id}
                className="flex flex-col items-center rounded-xl border border-gold/30 bg-[#0d0d0f] p-5 text-center"
              >
                <p className="font-display text-xl tracking-widest text-gold">ZISTEA</p>
                <p className="mt-0.5 text-xs uppercase tracking-wider text-white/50">
                  Scan to Order · {t.label}
                </p>
                {qrMap[t.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrMap[t.id]}
                    alt={`QR code for ${t.label}`}
                    className="my-4 h-44 w-44 rounded-lg border border-gold/30"
                  />
                ) : (
                  <div className="my-4 flex h-44 w-44 items-center justify-center rounded-lg border border-white/10 text-xs text-white/40">
                    Generating QR...
                  </div>
                )}
                <p className="break-all text-[11px] text-white/45">
                  {d2cBase.replace(/\/$/, "")}/menu?table={t.id}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: ITEM IMAGES */}
      {tab === "images" && (
        <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-6 space-y-4">
          <p className="text-xs text-white/60">
            Assign image URLs for menu cards (e.g. <code>/images/zistea/craft.webp</code> or external HTTPS image URL).
          </p>
          <div className="space-y-3 max-h-[520px] overflow-y-auto pr-2">
            {items.slice(0, 40).map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-white/[0.06] bg-black/30 p-3"
              >
                <div className="min-w-[180px] flex-1">
                  <p className="text-sm font-medium text-pearl">{item.name}</p>
                  <p className="text-xs text-white/45">{item.category_name}</p>
                </div>
                <input
                  type="text"
                  value={imgDrafts[item.id] ?? item.image_url ?? ""}
                  onChange={(e) =>
                    setImgDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                  }
                  placeholder="/images/zistea/craft.webp"
                  className="min-w-[240px] flex-1 rounded border border-white/10 bg-black/50 px-3 py-1.5 text-xs text-pearl"
                />
                <button
                  type="button"
                  onClick={() => saveImageUrl(item)}
                  className="rounded bg-gold px-3 py-1.5 text-xs font-semibold text-ink"
                >
                  Save
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
