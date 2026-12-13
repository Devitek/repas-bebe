ALTER TABLE "child_products" ADD COLUMN "age_allowed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "min_age_months" integer;