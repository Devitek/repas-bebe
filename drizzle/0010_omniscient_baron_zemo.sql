CREATE TABLE "off_snapshots" (
	"code" text PRIMARY KEY NOT NULL,
	"product" jsonb,
	"fetched_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shared_sent" (
	"product_id" integer PRIMARY KEY NOT NULL,
	"fingerprint" text NOT NULL,
	"sent_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shared_sent" ADD CONSTRAINT "shared_sent_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;