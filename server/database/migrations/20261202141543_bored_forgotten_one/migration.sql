CREATE TABLE "library_look" (
	"user_id" text PRIMARY KEY,
	"look" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shelf" (
	"user_id" text,
	"id" uuid DEFAULT gen_random_uuid(),
	"name" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shelf_pkey" PRIMARY KEY("user_id","id")
);
--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "shelf_id" uuid;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "custom_title" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "cover_hue" integer;--> statement-breakpoint
ALTER TABLE "book" ADD CONSTRAINT "book_shelf_fkey" FOREIGN KEY ("user_id","shelf_id") REFERENCES "shelf"("user_id","id");--> statement-breakpoint
ALTER TABLE "library_look" ADD CONSTRAINT "library_look_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "shelf" ADD CONSTRAINT "shelf_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;