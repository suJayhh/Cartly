const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'local.db');
const migrationPath = path.join(__dirname, 'drizzle/migrations/0001_schema_expansion.sql');

console.log('=== Cartly SQLite Migration ===\n');
console.log(`Database: ${dbPath}`);
console.log(`Migration: ${migrationPath}\n`);

// Read the migration SQL
const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
console.log('Migration SQL:');
console.log(migrationSQL);
console.log('\n--- Executing migration ---\n');

// Open database and execute
const db = new Database(dbPath);

try {
  // Split by semicolon and execute each statement
  const statements = migrationSQL.split(';').map(s => s.trim()).filter(s => s.length > 0);
  
  for (const stmt of statements) {
    console.log(`Executing: ${stmt}`);
    try {
      db.exec(stmt);
      console.log('  ✓ Success');
    } catch (stmtError) {
      console.log(`  ⚠ Warning: ${stmtError.message}`);
    }
  }
  
  console.log('\n=== Migration completed ===\n');
} catch (error) {
  console.error('Migration failed:', error.message);
  process.exit(1);
}

// Verify by checking table schemas
console.log('=== Verifying schema changes ===\n');

function getTableInfo(tableName) {
  try {
    const stmt = db.prepare(`PRAGMA table_info(${tableName})`);
    const columns = stmt.all();
    console.log(`\n${tableName} columns:`);
    columns.forEach(col => {
      console.log(`  - ${col.name}: ${col.type || 'N/A'} (nullable: ${col.notnull ? 'NO' : 'YES'}, default: ${col.dflt_value || 'none'})`);
    });
    return columns;
  } catch (error) {
    console.error(`Error getting ${tableName} info:`, error.message);
    return null;
  }
}

getTableInfo('stores');
getTableInfo('pricing');
getTableInfo('scan_items');

db.close();
console.log('\n=== Verification complete ===');
