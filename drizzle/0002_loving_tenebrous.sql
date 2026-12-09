CREATE TABLE `organizer_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`brand_name` varchar(150) NOT NULL,
	`contact_phone` varchar(30) NOT NULL,
	`bio` text,
	`bank_name` varchar(100) NOT NULL,
	`account_number` varchar(50) NOT NULL,
	`account_holder_name` varchar(150) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizer_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `organizer_profiles_user_id_unique` UNIQUE(`user_id`)
);

CREATE TABLE `withdrawals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`withdrawal_code` varchar(50) NOT NULL,
	`user_id` int NOT NULL,
	`amount` decimal(15,2) NOT NULL,
	`bank_name` varchar(100) NOT NULL,
	`account_number` varchar(50) NOT NULL,
	`account_holder_name` varchar(150) NOT NULL,
	`status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
	`admin_note` text,
	`processed_at` datetime,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `withdrawals_id` PRIMARY KEY(`id`),
	CONSTRAINT `withdrawals_withdrawal_code_unique` UNIQUE(`withdrawal_code`)
);

ALTER TABLE `organizer_profiles` ADD CONSTRAINT `organizer_profiles_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE cascade;
ALTER TABLE `withdrawals` ADD CONSTRAINT `withdrawals_user_id_users_id_fk` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE cascade;
CREATE INDEX `withdrawals_user_id_idx` ON `withdrawals` (`user_id`);
CREATE INDEX `withdrawals_status_idx` ON `withdrawals` (`status`);