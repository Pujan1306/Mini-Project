ALTER TABLE `users_table` RENAME TO `user_table`;--> statement-breakpoint
CREATE TABLE `messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`peer_id` text NOT NULL,
	`content` text NOT NULL,
	`is_me` integer NOT NULL,
	`timestamp` integer NOT NULL,
	FOREIGN KEY (`peer_id`) REFERENCES `peers`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `peers` (
	`id` text PRIMARY KEY NOT NULL,
	`endpoint_id` text,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`avatar_color` text NOT NULL,
	`is_connected` integer DEFAULT false,
	`last_seen` integer
);
--> statement-breakpoint
DROP INDEX `users_table_email_unique`;--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_user_table` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_user_table`("id", "name", "email") SELECT "id", "name", "email" FROM `user_table`;--> statement-breakpoint
DROP TABLE `user_table`;--> statement-breakpoint
ALTER TABLE `__new_user_table` RENAME TO `user_table`;--> statement-breakpoint
PRAGMA foreign_keys=ON;