import type { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";

export interface SeedCategory {
  name: string;
  slug: string;
  note?: string;
  items: Array<{ name: string; price: number; description?: string }>;
}

export const ZISTEA_MENU_SEED: SeedCategory[] = [
  {
    name: "Chai",
    slug: "chai",
    items: [
      { name: "Adrak Attack", price: 29 },
      { name: "Masala-e-magic", price: 29 },
      { name: "Cardamom Classic", price: 29 },
      { name: "Bambaiya Cutting", price: 29 },
      { name: "Choco Fusion", price: 39 },
      { name: "Butter Scotch Bliss", price: 39 },
      { name: "Vanilla Vibes", price: 39 },
      { name: "Caramel Kiss", price: 39 },
      { name: "Irani Ishq", price: 39 },
      { name: "Royal Almond", price: 39 },
      { name: "Strawberry Charm", price: 39 },
      { name: "Pistachio Pleasure", price: 39 },
      { name: "Saffron Royale", price: 39 },
    ],
  },
  {
    name: "Hot Coffee",
    slug: "hot-coffee",
    items: [
      { name: "Black Kick", price: 49 },
      { name: "Desi Brew", price: 59 },
      { name: "Creamy Butter", price: 69 },
      { name: "Almond Shot", price: 69 },
      { name: "Caramel Craze", price: 69 },
      { name: "Choco Lava", price: 69 },
      { name: "Vanilla Bliss", price: 69 },
      { name: "Butter Scotch Cup", price: 69 },
      { name: "Hazelnut Bliss", price: 69 },
    ],
  },
  {
    name: "Cold Coffee",
    slug: "cold-coffee",
    items: [
      { name: "Classic Brew", price: 79 },
      { name: "Chocolate Frappe", price: 99 },
      { name: "Vanilla Bliss", price: 99 },
      { name: "Caramel Craze", price: 119 },
      { name: "Butter Scotch Cup", price: 119 },
      { name: "Hazelnut Bliss", price: 129 },
    ],
  },
  {
    name: "Milk Shakes",
    slug: "milk-shakes",
    items: [
      { name: "Banana Velvet Shake", price: 89 },
      { name: "Mango Majesty", price: 99 },
      { name: "Butter Scotch Gold", price: 109 },
      { name: "Strawberry Velvet Shake", price: 119 },
      { name: "Black Current Crush", price: 119 },
      { name: "Dark Oreo Delight", price: 119 },
      { name: "Dark Chocolate Shake", price: 119 },
      { name: "Crushed Kit-Kat Shake", price: 129 },
      { name: "Royale Biscoff Shake", price: 149 },
    ],
  },
  {
    name: "Beverages",
    slug: "beverages",
    items: [
      { name: "Mint Mirage", price: 69 },
      { name: "Blue Lagoon Splash", price: 79 },
      { name: "Red Blush Melon", price: 89 },
      { name: "Midnight Khatta", price: 89 },
      { name: "Blue Berry Bloom", price: 99 },
      { name: "Cren Crimson Chill", price: 99 },
      { name: "Berry Eclipse", price: 99 },
    ],
  },
  {
    name: "Drinks",
    slug: "drinks",
    items: [
      { name: "Cold Drink", price: 29 },
      { name: "Masala Cold Drink", price: 49 },
      { name: "Hell Energy (With Ice Cubes)", price: 99 },
      { name: "Water as per M.R.P.", price: 20, description: "Charged as per M.R.P." },
    ],
  },
  {
    name: "Quick Bites",
    slug: "quick-bites",
    items: [
      { name: "Bun Maska", price: 39 },
      { name: "Sweet Corn", price: 79 },
      { name: "Sweet Corn Chat", price: 89 },
      { name: "Nachos with Cheese dip", price: 89 },
      { name: "Veggies Nachos Chat", price: 99 },
      { name: "Veg Cheese Nuggets", price: 99 },
      { name: "Cheese Cigar Roll", price: 99 },
    ],
  },
  {
    name: "Spiral Potatos",
    slug: "spiral-potatos",
    items: [
      { name: "Classic Salted Twister", price: 79 },
      { name: "Peri Peri Twister", price: 89 },
      { name: "Korean Spicy Twister", price: 89 },
      { name: "Cheesy Overloaded Twister", price: 109 },
    ],
  },
  {
    name: "Sandwich",
    slug: "sandwich",
    items: [
      { name: "Crispy Aloo Crushed", price: 99 },
      { name: "Sweet Corn Mayo Melt", price: 99 },
      { name: "Veggies Delight Fusion", price: 99 },
      { name: "Paneer Supreme Grilled", price: 119 },
      { name: "Tandoori Paneer Sandwich", price: 129 },
      { name: "Veggie Cheese Bomb", price: 129 },
      { name: "Masala-e-Makhni Sandwich", price: 139 },
    ],
  },
  {
    name: "Fries",
    slug: "fries",
    items: [
      { name: "Simple Salted Smiles", price: 69 },
      { name: "Peri Peri Punch", price: 79 },
      { name: "Chilli Garlic Chatkare", price: 89 },
      { name: "Lemon Chilli Attack", price: 89 },
      { name: "Korean Kimchi Fries", price: 99 },
      { name: "Spicy Schezwan Shots", price: 99 },
      { name: "Cheesy Corn Mayo Fries", price: 109 },
      { name: "Cheesy Overloaded", price: 119 },
    ],
  },
  {
    name: "Burger",
    slug: "burger",
    items: [
      { name: "Aloo Tikki Bites", price: 59 },
      { name: "Double Decor Aloo Bites", price: 79 },
      { name: "Cheesy Aloo Tikki Bites", price: 89 },
      { name: "Schezwan Blast", price: 89 },
      { name: "Spicy Tandoori Bites", price: 89 },
      { name: "Masala Makhni Burger", price: 89 },
      { name: "Chilli Garlic Burger", price: 89 },
      { name: "Paneer Delight", price: 89 },
      { name: "Cheesy Paneer Delight", price: 119 },
      { name: "Double Aloo Tikki with Cheese", price: 119 },
    ],
  },
  {
    name: "Pizza",
    slug: "pizza",
    note: "Rs. 30 Extra For Extra Cheese",
    items: [
      { name: "Classic Margherita Magic", price: 99, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Onion O' Clock", price: 129, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Capsi Crunch", price: 129, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Tomato Tangy Treat", price: 129, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Corny Affair", price: 139, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Fresh Veggie Delight", price: 159, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Paneer-e-zaika", price: 169, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Zaika-e-Tandoori Paneer", price: 179, description: "Rs. 30 Extra For Extra Cheese" },
      { name: "Paneer Masala Makhni Pizza", price: 189, description: "Rs. 30 Extra For Extra Cheese" },
    ],
  },
  {
    name: "Pasta",
    slug: "pasta",
    items: [
      { name: "Red Hot Waves", price: 99 },
      { name: "Zaika-e-schezwan", price: 99 },
      { name: "Tangy Tomato Pasta", price: 99 },
      { name: "Pretty Pink Pasta", price: 129 },
      { name: "Smoky Tandoori Waves", price: 129 },
      { name: "Masala-e-Makhni", price: 129 },
      { name: "Creamy White Waves", price: 149 },
    ],
  },
  {
    name: "Momo",
    slug: "momo",
    items: [
      { name: "Veg Fried Momo (10 pcs.)", price: 99 },
      { name: "Kurkure Momo (10 pcs.)", price: 139 },
      { name: "Cheesy Corn (8 pcs.)", price: 169 },
    ],
  },
  {
    name: "Gravy Momo",
    slug: "gravy-momo",
    items: [
      { name: "Desi Chatni Momo (8 pcs.)", price: 119 },
      { name: "Spicy Schezwan Momo (8 pcs.)", price: 129 },
      { name: "Tandoori Momo (8 pcs.)", price: 139 },
      { name: "Masala Makhni Momo (8 pcs.)", price: 139 },
    ],
  },
  {
    name: "Spring Roll",
    slug: "spring-roll",
    items: [
      { name: "Spring Roll (2 pcs.)", price: 79 },
      { name: "Kurkure Spring Roll (2 pcs.)", price: 119 },
    ],
  },
  {
    name: "Chilli Potato",
    slug: "chilli-potato",
    items: [
      { name: "Chilli Potato", price: 119 },
      { name: "Honey Chilli Potato", price: 129 },
      { name: "Chilli Paneer", price: 179 },
    ],
  },
  {
    name: "Fried Rice",
    slug: "fried-rice",
    items: [
      { name: "Veg Fried Rice", price: 89 },
      { name: "Spicy Schezwan Rice", price: 99 },
      { name: "Paneer Fried Rice", price: 109 },
    ],
  },
  {
    name: "Noodles",
    slug: "noodles",
    items: [
      { name: "Veg Noodle", price: 89 },
      { name: "Paneer Veg Noodle", price: 109 },
      { name: "Korean Ramen Noodle (Extra Spicy)", price: 119, description: "Extra Spicy" },
    ],
  },
  {
    name: "Wraps",
    slug: "wraps",
    items: [
      { name: "Classic Aloo Roll-up", price: 69 },
      { name: "Cheesy Aloo Roll-up", price: 89 },
      { name: "Paneer Roll-up", price: 89 },
      { name: "Cheesy Paneer Roll-up", price: 109 },
    ],
  },
  {
    name: "Maggie",
    slug: "maggie",
    items: [
      { name: "Classic Maggie", price: 59 },
      { name: "Double Masala Delight", price: 69 },
      { name: "Veg Maggie", price: 79 },
      { name: "Corny Twist", price: 79 },
      { name: "Spicy Schezwan Maggie", price: 79 },
      { name: "Buttery Tales", price: 89 },
      { name: "Paneer-e-maggie", price: 89 },
      { name: "Punjabi Cheese Butter Tadka", price: 119 },
    ],
  },
  {
    name: "Desserts",
    slug: "desserts",
    items: [
      { name: "Vanilla Cup Cake", price: 89 },
      { name: "Chocolate Cup Cake", price: 99 },
      { name: "Choco Lava Cake", price: 129 },
      { name: "Loaded Chocolate Brownie", price: 149 },
      { name: "Korean Strawberry Dessert Box", price: 149 },
      { name: "Korean Chocolate Dessert Box", price: 149 },
      { name: "Ruby Red Velvet Cake", price: 149 },
    ],
  },
];

export function seedZisteaMenu(db: DatabaseSync): void {
  const existing = (db.prepare("SELECT COUNT(*) AS n FROM menu_categories").get() as { n: number }).n;
  if (existing > 0) return;

  const now = new Date().toISOString();
  const insertCat = db.prepare(
    "INSERT INTO menu_categories (id, name, slug, sort_order, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)",
  );
  const insertItem = db.prepare(
    `INSERT INTO menu_items (id, category_id, name, price, description, image_url, is_veg, is_available, sort_order, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, NULL, 1, 1, ?, ?, ?)`,
  );

  ZISTEA_MENU_SEED.forEach((cat, catIdx) => {
    const catId = `cat_${crypto.randomBytes(6).toString("hex")}`;
    insertCat.run(catId, cat.name, cat.slug, catIdx + 1, now);
    cat.items.forEach((item, itemIdx) => {
      const itemId = `itm_${crypto.randomBytes(6).toString("hex")}`;
      insertItem.run(
        itemId,
        catId,
        item.name,
        item.price,
        item.description ?? null,
        itemIdx + 1,
        now,
        now,
      );
    });
  });

  // Seed one sample welcome coupon (inactive by default or active for demo)
  const couponCount = (db.prepare("SELECT COUNT(*) AS n FROM menu_coupons").get() as { n: number }).n;
  if (couponCount === 0) {
    db.prepare(
      "INSERT INTO menu_coupons (id, code, discount_percent, max_discount, min_order, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, ?)",
    ).run(`cpn_${crypto.randomBytes(6).toString("hex")}`, "ZISTEA10", 10, 100, 199, now);
  }
}
