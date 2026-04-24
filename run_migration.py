#!/usr/bin/env python3
"""
Cartly SQLite Migration Script
Run with: python3 /mnt/coding-projects/Cartly/run_migration.py
"""
import sqlite3
import os
import sys

db_path = '/mnt/coding-projects/Cartly/local.db'

print('=' * 60)
print('Cartly SQLite Migration')
print('=' * 60)
print(f'\nDatabase: {db_path}')
print(f'Database exists: {os.path.exists(db_path)}')
if os.path.exists(db_path):
    print(f'Database size: {os.path.getsize(db_path):,} bytes')
print()

if not os.path.exists(db_path):
    print(f'ERROR: Database not found at {db_path}')
    sys.exit(1)

conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# First, let's see what tables exist
print('Existing tables:')
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
for row in cursor.fetchall():
    print(f'  - {row[0]}')
print()

statements = [
    "ALTER TABLE `stores` ADD `flyer_url` text",
    "ALTER TABLE `pricing` ADD `unit_size` text",
    "ALTER TABLE `pricing` ADD `unit_price` real",
    "ALTER TABLE `pricing` ADD `flyer_proof_url` text",
    "ALTER TABLE `pricing` ADD `valid_until` integer",
    "ALTER TABLE `scan_items` ADD `home_store_price` real",
    "ALTER TABLE `scan_items` ADD `best_store_id` integer REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE set null",
    "ALTER TABLE `scan_items` ADD `best_price` real",
    "ALTER TABLE `scan_items` ADD `savings` real",
]

print('=' * 60)
print('Executing migrations')
print('=' * 60)
print()

for stmt in statements:
    try:
        cursor.execute(stmt)
        print(f'OK: {stmt}')
    except Exception as e:
        print(f'ERROR: {stmt}')
        print(f'  -> {e}')

conn.commit()

# Verify
print()
print('=' * 60)
print('Verifying schema changes')
print('=' * 60)

for table in ['stores', 'pricing', 'scan_items']:
    try:
        cursor.execute(f"PRAGMA table_info({table})")
        cols = cursor.fetchall()
        print(f'\n{table} columns ({len(cols)} total):')
        for col in cols:
            name = col[1]
            col_type = col[2] or 'TEXT'
            nullable = 'YES' if col[3] == 0 else 'NO'
            pk = ' (PRIMARY KEY)' if col[5] else ''
            print(f'  - {name}: {col_type} (nullable: {nullable}){pk}')
    except Exception as e:
        print(f'\nError getting {table} info: {e}')

conn.close()
print()
print('=' * 60)
print('Migration complete!')
print('=' * 60)
