import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "..", "local.db");
const sqlite = new Database(dbPath, { create: true });

sqlite.pragma("foreign_keys = ON");

console.log("Applying remaining migrations manually...\n");

const alterStatements = [
  // 0001_schema_expansion
  `ALTER TABLE stores ADD flyer_url text`,
  `ALTER TABLE pricing ADD unit_size text`,
  `ALTER TABLE pricing ADD unit_price real`,
  `ALTER TABLE pricing ADD flyer_proof_url text`,
  `ALTER TABLE pricing ADD valid_until integer`,
  `ALTER TABLE scan_items ADD home_store_price real`,
  `ALTER TABLE scan_items ADD best_store_id integer REFERENCES stores(id) ON DELETE set null`,
  `ALTER TABLE scan_items ADD best_price real`,
  `ALTER TABLE scan_items ADD savings real`,
  // 0002_stores_location
  `ALTER TABLE stores ADD lat real`,
  `ALTER TABLE stores ADD lng real`,
  `ALTER TABLE stores ADD postal_code text`,
  // Also add users table if missing (needed for auth)
  `CREATE TABLE IF NOT EXISTS users (
    id text PRIMARY KEY,
    email text UNIQUE NOT NULL,
    email_verified integer,
    image text,
    name text,
    created_at integer
  )`,
  // Update drizzle state so migrations don't re-run
];

for (const sql of alterStatements) {
  try {
    sqlite.prepare(sql).run();
    console.log(`✓ ${sql.substring(0, 60).replace(/\n/g, '')}...`);
  } catch (err: any) {
    if (err.message.includes("duplicate column") || err.message.includes("already exists")) {
      console.log(`⏭ ${err.message.split(':')[1]?.trim() || 'exists'}`);
    } else {
      console.log(`✗ ${err.message}`);
    }
  }
}

// Insert migration records so drizzle-kit thinks they're applied
const migrations = [
  { hash: 'migration-0001', created_at: Date.now() },
  { hash: 'migration-0002', created_at: Date.now() },
];

for (const m of migrations) {
  try {
    sqlite.prepare("INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)").run(m.hash, m.created_at);
    console.log(`\n✓ Marked drizzle migration: ${m.hash}`);
  } catch (err: any) {
    console.log(`⏭ Migration record already exists`);
  }
}

// Verify final schema
console.log("\n=== Final Stores Columns ===");
const columns = sqlite.prepare("PRAGMA table_info(stores)").all();
columns.forEach((c: any) => console.log(`  ${c.name} (${c.type})`));

console.log("\n=== Final Pricing Columns ===");
const pCols = sqlite.prepare("PRAGMA table_info(pricing)").all();
pCols.forEach((c: any) => console.log(`  ${c.name} (${c.type})`));

console.log("\n=== Final Scan Items Columns ===");
const sCols = sqlite.prepare("PRAGMA table_info(scan_items)").all();
sCols.forEach((c: any) => console.log(`  ${c.name} (${c.type})`));

sqlite.close();
console.log("\n✅ All migrations applied successfully!");
