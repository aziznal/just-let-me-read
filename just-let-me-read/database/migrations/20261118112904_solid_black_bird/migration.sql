CREATE TABLE `book_upload` (
	`user_id` text NOT NULL,
	`book_id` text NOT NULL,
	`uploaded_at` text NOT NULL,
	CONSTRAINT `book_upload_pk` PRIMARY KEY(`user_id`, `book_id`),
	CONSTRAINT `fk_book_upload_book_id_library_book_id_fk` FOREIGN KEY (`book_id`) REFERENCES `library_book`(`id`) ON DELETE CASCADE
);
