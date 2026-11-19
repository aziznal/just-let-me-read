CREATE TABLE "device" (
	"user_id" text,
	"id" uuid,
	"name" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "device_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE TABLE "book" (
	"user_id" text,
	"content_hash" text,
	"title" text NOT NULL,
	"page_count" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "book_pkey" PRIMARY KEY("user_id","content_hash")
);
--> statement-breakpoint
CREATE TABLE "reading_session" (
	"user_id" text,
	"id" uuid,
	"device_id" uuid NOT NULL,
	"book_content_hash" text NOT NULL,
	"start_location" jsonb NOT NULL,
	"end_location" jsonb NOT NULL,
	"furthest_page" integer NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_session_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
CREATE INDEX "reading_session_user_id_ended_at_idx" ON "reading_session" ("user_id","ended_at");--> statement-breakpoint
CREATE INDEX "reading_session_book_device_ended_at_idx" ON "reading_session" ("user_id","book_content_hash","device_id","ended_at");--> statement-breakpoint
ALTER TABLE "device" ADD CONSTRAINT "device_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "book" ADD CONSTRAINT "book_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_device_fkey" FOREIGN KEY ("user_id","device_id") REFERENCES "device"("user_id","id");--> statement-breakpoint
ALTER TABLE "reading_session" ADD CONSTRAINT "reading_session_book_fkey" FOREIGN KEY ("user_id","book_content_hash") REFERENCES "book"("user_id","content_hash");