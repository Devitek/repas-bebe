CREATE TYPE "public"."skip_reason" AS ENUM('repas_saute', 'autre_chose');--> statement-breakpoint
ALTER TABLE "menu_entries" ADD COLUMN "skip_reason" "skip_reason";--> statement-breakpoint
ALTER TABLE "menu_entries" ADD COLUMN "skip_note" text;