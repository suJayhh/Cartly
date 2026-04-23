/**
 * Drizzle ORM connection exports for Cartly
 * Exports the SQLite database connection and all schema tables
 */

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

// Initialize SQLite database connection
const sqlite = new Database("./local.db");

// Create drizzle instance with schema
export const localDb = drizzle(sqlite, { schema });

// Export schema tables for use throughout the app
export { schema };
export { sqlite };
