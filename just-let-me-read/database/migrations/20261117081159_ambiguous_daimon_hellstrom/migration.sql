CREATE TABLE `library_book` (
	`id` text PRIMARY KEY,
	`content_hash` text NOT NULL,
	`title` text NOT NULL,
	`page_count` integer NOT NULL,
	`added_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `local_tracking` (
	`book_id` text PRIMARY KEY,
	`location` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT `fk_local_tracking_book_id_library_book_id_fk` FOREIGN KEY (`book_id`) REFERENCES `library_book`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `server_tracking` (
	`user_id` text NOT NULL,
	`id` text NOT NULL,
	`book_id` text NOT NULL,
	`start_location` text NOT NULL,
	`end_location` text NOT NULL,
	`furthest_page` integer NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text NOT NULL,
	CONSTRAINT `server_tracking_pk` PRIMARY KEY(`user_id`, `id`),
	CONSTRAINT `fk_server_tracking_book_id_library_book_id_fk` FOREIGN KEY (`book_id`) REFERENCES `library_book`(`id`)
);
