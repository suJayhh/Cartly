-- Migration: 0001_schema_expansion
-- Milestone A1: Add flyer, unit pricing, and scan savings fields
-- Generated: 2026-04-24

-- Stores: Add flyerUrl for weekly flyer link (cashier price-match proof)
ALTER TABLE `stores` ADD `flyer_url` text;

-- Pricing: Add unit pricing, flyer proof, and validity fields
ALTER TABLE `pricing` ADD `unit_size` text;
ALTER TABLE `pricing` ADD `unit_price` real;
ALTER TABLE `pricing` ADD `flyer_proof_url` text;
ALTER TABLE `pricing` ADD `valid_until` integer;

-- Scan Items: Add home store vs best store savings fields
ALTER TABLE `scan_items` ADD `home_store_price` real;
ALTER TABLE `scan_items` ADD `best_store_id` integer REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE set null;
ALTER TABLE `scan_items` ADD `best_price` real;
ALTER TABLE `scan_items` ADD `savings` real;
