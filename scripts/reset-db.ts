import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "..", "local.db");

const sqlite = new Database(dbPath);

// Enable WAL mode and foreign keys
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = OFF"); // disable while dropping/creating

console.log("🧹 Dropping all existing tables...");

const tables = [
  "scan_items",
  "scan_history",
  "pricing",
  "products",
  "stores",
  "users",
  "__drizzle_migrations",
];

for (const table of tables) {
  try {
    sqlite.prepare(`DROP TABLE IF EXISTS ${table}`).run();
    console.log(`  ✓ Dropped ${table}`);
  } catch (err: any) {
    console.log(`  ⏭ ${table}: ${err.message}`);
  }
}

// Clean up sqlite_sequence
sqlite.prepare("DELETE FROM sqlite_sequence WHERE name IN (?, ?, ?, ?, ?, ?)").run(
  "users", "stores", "products", "pricing", "scan_history", "scan_items"
);

console.log("\n🏗️  Creating tables from current schema...");

const statements = [
  // users
  `CREATE TABLE users (
    id TEXT PRIMARY KEY NOT NULL,
    device_id TEXT NOT NULL UNIQUE,
    home_location TEXT,
    created_at INTEGER NOT NULL
  )`,

  // stores
  `CREATE TABLE stores (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    logo_url TEXT,
    flyer_url TEXT,
    lat REAL,
    lng REAL,
    postal_code TEXT,
    created_at INTEGER NOT NULL
  )`,

  // products
  `CREATE TABLE products (
    id TEXT PRIMARY KEY NOT NULL,
    upc TEXT NOT NULL UNIQUE,
    normalized_name TEXT NOT NULL,
    generic_name TEXT,
    brand TEXT,
    category TEXT,
    standard_unit TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`,

  // pricing
  `CREATE TABLE pricing (
    id TEXT PRIMARY KEY NOT NULL,
    product_id TEXT NOT NULL,
    store_id TEXT NOT NULL,
    price REAL NOT NULL,
    raw_name TEXT NOT NULL,
    unit_size TEXT,
    unit_price REAL,
    flyer_proof_url TEXT,
    valid_until INTEGER,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (store_id) REFERENCES stores(id) ON UPDATE no action ON DELETE cascade
  )`,

  // scan_history
  `CREATE TABLE scan_history (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    store_id TEXT NOT NULL,
    scanned_at INTEGER NOT NULL,
    FOREIGN KEY (store_id) REFERENCES stores(id) ON UPDATE no action ON DELETE set null
  )`,

  // scan_items
  `CREATE TABLE scan_items (
    id TEXT PRIMARY KEY NOT NULL,
    scan_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    price_found REAL NOT NULL,
    home_store_price REAL,
    best_store_id TEXT,
    best_price REAL,
    savings REAL,
    FOREIGN KEY (scan_id) REFERENCES scan_history(id) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE no action ON DELETE cascade,
    FOREIGN KEY (best_store_id) REFERENCES stores(id) ON UPDATE no action ON DELETE set null
  )`,

  // drizzle migrations tracking
  `CREATE TABLE __drizzle_migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    hash TEXT NOT NULL UNIQUE,
    created_at INTEGER
  )`,
];

for (const sql of statements) {
  sqlite.prepare(sql).run();
  const tableName = sql.match(/CREATE TABLE (\w+)/)?.[1];
  console.log(`  ✓ Created ${tableName}`);
}

sqlite.pragma("foreign_keys = ON");
sqlite.close();

console.log("\n✅ Database reset complete with current schema.");
console.log("   Next: npx tsx scripts/seed.ts");
console.log("         npx tsx scripts/seed-grocery.ts");
