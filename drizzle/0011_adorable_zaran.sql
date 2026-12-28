-- Nettoyage avant les contraintes (écrit à la main). Un seul menu par enfant et
-- par semaine : le menu validé s'il existe, sinon le plus récent.
DELETE FROM "menus" m USING (
  SELECT "id", row_number() OVER (
    PARTITION BY "child_id", "week_start"
    ORDER BY ("status" = 'validated') DESC, "created_at" DESC, "id" DESC
  ) AS rang
  FROM "menus"
) d WHERE m."id" = d."id" AND d.rang > 1;--> statement-breakpoint
-- Une seule case par repas
DELETE FROM "menu_entries" e USING (
  SELECT "id", row_number() OVER (PARTITION BY "menu_id", "day", "slot" ORDER BY "id") AS rang
  FROM "menu_entries"
) d WHERE e."id" = d."id" AND d.rang > 1;--> statement-breakpoint
UPDATE "products" SET "stock" = 0 WHERE "stock" < 0;--> statement-breakpoint
UPDATE "barcodes" SET "units_per_pack" = LEAST(12, GREATEST(1, "units_per_pack")) WHERE "units_per_pack" NOT BETWEEN 1 AND 12;--> statement-breakpoint
CREATE UNIQUE INDEX "menu_entries_menu_id_day_slot_unique" ON "menu_entries" USING btree ("menu_id","day","slot");--> statement-breakpoint
CREATE UNIQUE INDEX "menus_child_id_week_start_unique" ON "menus" USING btree ("child_id","week_start");--> statement-breakpoint
ALTER TABLE "barcodes" ADD CONSTRAINT "barcodes_units_per_pack_check" CHECK ("barcodes"."units_per_pack" BETWEEN 1 AND 12);--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_stock_check" CHECK ("products"."stock" >= 0);