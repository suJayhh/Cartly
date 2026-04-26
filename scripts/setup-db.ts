import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const dbPath = path.join(__dirname, "..", "local.db");

// Delete existing empty DB file if it exists
if (fs.existsSync(dbPath) && fs.statSync(dbPath).size === 0) {
  fs.unlinkSync(dbPath);
  console.log("Removed empty database file");
}

// Read all migration SQL files
const migrationsDir = path.join(__dirname, "..", "drizzle", "migrations");
const migrationFiles = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();

console.log(`Found ${migrationFiles.length} migration files to apply...`);

// Connect and execute migrations
const sqlite = new Database(dbPath, { create: true } as any);

sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

for (const file of migrationFiles) {
  const filePath = path.join(migrationsDir, file);
  console.log(`Applying ${file}...`);
  let sql = fs.readFileSync(filePath, "utf-8");
  
  // Remove comments but keep structure
  sql = sql.replace(/--.*$/gm, '');
  
  // Split by semicolons and clean up
  const statements = sql.split(';')
    .map(s => s.trim().replace(/\n/g, ' '))
    .filter(s => s.length > 0 && !s.startsWith('/*') && !s.startsWith('--'));
  
  for (const statement of statements) {
    if (!statement.trim()) continue;
    try {
      sqlite.prepare(statement).run();
      console.log(`  ✓ ${statement.substring(0, 60)}...`);
    } catch (err: any) {
      // Ignore table/column already exists errors
      if (err.message.includes("already exists") || 
          err.message.includes("duplicate column")) {
        console.log(`  ⏭ Skip: ${err.message}`);
      } else {
        console.error(`  ❌ Error: ${err.message}`);
        console.error(`    SQL: ${statement}`);
      }
    }
  }
}

// Verify tables exist
const tables = sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
console.log("\n✅ Database tables created:");
tables.forEach((t: any) => console.log(`   - ${t.name}`));

sqlite.close();
console.log("\n✨ Database setup complete! Run 'npx tsx scripts/seed.ts' next.");
