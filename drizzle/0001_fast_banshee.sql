CREATE TABLE `order_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_id` int NOT NULL,
	`ticket_type_id` int NOT NULL,
	`quantity` int NOT NULL,
	`unit_price` decimal(15,2) NOT NULL,
	`subtotal` decimal(15,2) NOT NULL,
	CONSTRAINT `order_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`order_code` varchar(50) NOT NULL,
	`user_id` int NOT NULL,
	`event_id` int NOT NULL,
	`customer_name` varchar(100) NOT NULL,
	`customer_email` varchar(150) NOT NULL,
	`customer_phone` varchar(20) NOT NULL,
	`total_amount` decimal(15,2) NOT NULL,
	`payment_status` enum('pending','paid','expired','failed') NOT NULL DEFAULT 'pending',
	`escrow_status` enum('none','held','released','refunded') NOT NULL DEFAULT 'none',
	`snap_token` varchar(255),
	`snap_redirect_url` text,
	`payment_method` varchar(50),
	`paid_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`),
	CONSTRAINT `orders_order_code_unique` UNIQUE(`order_code`)
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticket_code` varchar(64) NOT NULL,
	`order_id` int NOT NULL,
	`order_item_id` int NOT NULL,
	`event_id` int NOT NULL,
	`ticket_type_id` int NOT NULL,
	`user_id` int NOT NULL,
	`attendee_name` varchar(100) NOT NULL,
	`status` enum('valid','used','cancelled') NOT NULL DEFAULT 'valid',
	`checked_in_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `tickets_id` PRIMARY KEY(`id`),
	CONSTRAINT `tickets_ticket_code_unique` UNIQUE(`ticket_code`)
);
--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `order_items` ADD CONSTRAINT `order_items_ticket_type_id_ticket_types_id_fk` FOREIGN KEY (`ticket_type_id`) REFERENCES `ticket_types`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `orders` ADD CONSTRAINT `orders_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `tickets` ADD CONSTRAINT `tickets_order_id_orders_id_fk` FOREIGN KEY (`order_id`) REFERENCES `orders`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `tickets` ADD CONSTRAINT `tickets_order_item_id_order_items_id_fk` FOREIGN KEY (`order_item_id`) REFERENCES `order_items`(`id`) ON DELETE cascade ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `tickets` ADD CONSTRAINT `tickets_event_id_events_id_fk` FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `tickets` ADD CONSTRAINT `tickets_ticket_type_id_ticket_types_id_fk` FOREIGN KEY (`ticket_type_id`) REFERENCES `ticket_types`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
ALTER TABLE `tickets` ADD CONSTRAINT `tickets_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX `order_items_order_id_idx` ON `order_items` (`order_id`);--> statement-breakpoint
CREATE INDEX `orders_user_id_idx` ON `orders` (`user_id`);--> statement-breakpoint
CREATE INDEX `orders_event_id_idx` ON `orders` (`event_id`);--> statement-breakpoint
CREATE INDEX `orders_status_idx` ON `orders` (`payment_status`);--> statement-breakpoint
CREATE INDEX `tickets_user_id_idx` ON `tickets` (`user_id`);--> statement-breakpoint
CREATE INDEX `tickets_event_id_idx` ON `tickets` (`event_id`);