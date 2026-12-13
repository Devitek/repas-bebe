CREATE TYPE "public"."avatar" AS ENUM('renard', 'ours', 'lapin', 'chat', 'hibou', 'grenouille', 'baleine', 'pingouin', 'fraise', 'panda');--> statement-breakpoint
CREATE TABLE "child_products" (
	"child_id" integer NOT NULL,
	"product_id" integer NOT NULL,
	"rating" "rating",
	"in_menus" boolean DEFAULT true NOT NULL,
	CONSTRAINT "child_products_child_id_product_id_pk" PRIMARY KEY("child_id","product_id")
);
--> statement-breakpoint
CREATE TABLE "children" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"avatar" "avatar" DEFAULT 'renard' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
-- Reprise des données (écrit à la main) : une instance qui a déjà des menus ou
-- des notes les rattache à un premier enfant, « Bébé », renommable ensuite.
-- Une instance vierge n'a pas d'enfant : l'app crée le premier au démarrage.
INSERT INTO "children" ("name", "avatar")
SELECT 'Bébé', 'renard'
WHERE EXISTS (SELECT 1 FROM "menus")
   OR EXISTS (SELECT 1 FROM "products" WHERE "rating" IS NOT NULL OR "in_menus" = false);--> statement-breakpoint
INSERT INTO "child_products" ("child_id", "product_id", "rating", "in_menus")
SELECT c."id", p."id", p."rating", p."in_menus"
FROM "products" p CROSS JOIN (SELECT min("id") AS "id" FROM "children") c
WHERE c."id" IS NOT NULL AND (p."rating" IS NOT NULL OR p."in_menus" = false);--> statement-breakpoint
ALTER TABLE "menus" ADD COLUMN "child_id" integer;--> statement-breakpoint
UPDATE "menus" SET "child_id" = (SELECT min("id") FROM "children");--> statement-breakpoint
ALTER TABLE "menus" ALTER COLUMN "child_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "child_products" ADD CONSTRAINT "child_products_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "child_products" ADD CONSTRAINT "child_products_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menus" ADD CONSTRAINT "menus_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "rating";--> statement-breakpoint
ALTER TABLE "products" DROP COLUMN "in_menus";
