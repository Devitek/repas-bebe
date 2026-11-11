CREATE TYPE "public"."rating" AS ENUM('adore', 'bof', 'pas_aime');--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "rating" "rating";--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "in_menus" boolean DEFAULT true NOT NULL;