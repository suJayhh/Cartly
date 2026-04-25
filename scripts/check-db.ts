import Database from "better-sqlite3";
import path from "path";

const dbPath = path.join(__dirname, "..", "local.db");
const sqlite = new Database(dbPath);

// Check current schema
const tables = sqlite.prepare("SELECT name, sql FROM sqlite_master WHERE type='table'").all();
console.log("=== Current Database Schema ===\n");
tables.forEach((t: any) => {
  console.log(`${t.name}:`);
  console.log(t.sql);
  console.log();
});

// Check if stores has the expected columns
const columns = sqlite.prepare("PRAGMA table_info(stores)").all();
console.log("=== Stores Columns ===");
columns.forEach((c: any) => console.log(`  ${c.name} (${c.type})`));

sqlite.close();
