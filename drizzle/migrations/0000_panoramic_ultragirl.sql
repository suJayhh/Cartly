CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`device_id` text NOT NULL,
	`home_location` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_device_id_unique` ON `users` (`device_id`);--> statement-breakpoint
CREATE TABLE `stores` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`logo_url` text,
	`flyer_url` text,
	`lat` real,
	`lng` real,
	`postal_code` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `stores_slug_unique` ON `stores` (`slug`);--> statement-breakpoint
CREATE TABLE `products` (
	`id` text PRIMARY KEY NOT NULL,
	`upc` text NOT NULL,
	`normalized_name` text NOT NULL,
	`generic_name` text,
	`brand` text,
	`category` text,
	`standard_unit` text NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `products_upc_unique` ON `products` (`upc`);--> statement-breakpoint
CREATE TABLE `pricing` (
	`id` text PRIMARY KEY NOT NULL,
	`product_id` text NOT NULL,
	`store_id` text NOT NULL,
	`price` real NOT NULL,
	`raw_name` text NOT NULL,
	`unit_size` text,
	`unit_price` real,
	`flyer_proof_url` text,
	`valid_until` integer,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `scan_history` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`store_id` text NOT NULL,
	`scanned_at` integer NOT NULL,
	FOREIGN KEY (`store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `scan_items` (
	`id` text PRIMARY KEY NOT NULL,
	`scan_id` text NOT NULL,
	`product_id` text NOT NULL,
	`price_found` real NOT NULL,
	`home_store_price` real,
	`best_store_id` text,
	`best_price` real,
	`savings` real,
	FOREIGN KEY (`scan_id`) REFERENCES `scan_history`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`product_id`) REFERENCES `products`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`best_store_id`) REFERENCES `stores`(`id`) ON UPDATE no action ON DELETE set null
);
