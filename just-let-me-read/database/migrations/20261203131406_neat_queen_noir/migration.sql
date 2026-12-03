CREATE TABLE `book_removal` (
	`user_id` text NOT NULL,
	`content_hash` text NOT NULL,
	`removed_at` text NOT NULL,
	CONSTRAINT `book_removal_pk` PRIMARY KEY(`user_id`, `content_hash`)
);
