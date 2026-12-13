CREATE TABLE "plannings" (
	"id" serial PRIMARY KEY NOT NULL,
	"child_id" integer NOT NULL,
	"name" text NOT NULL,
	"home_mask" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "week_plans" (
	"child_id" integer NOT NULL,
	"week_start" date NOT NULL,
	"planning_id" integer,
	"home_mask" integer NOT NULL,
	CONSTRAINT "week_plans_child_id_week_start_pk" PRIMARY KEY("child_id","week_start")
);
--> statement-breakpoint
ALTER TABLE "children" ADD COLUMN "default_planning_id" integer;--> statement-breakpoint
ALTER TABLE "plannings" ADD CONSTRAINT "plannings_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_plans" ADD CONSTRAINT "week_plans_child_id_children_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."children"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "week_plans" ADD CONSTRAINT "week_plans_planning_id_plannings_id_fk" FOREIGN KEY ("planning_id") REFERENCES "public"."plannings"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "children" ADD CONSTRAINT "children_default_planning_id_plannings_id_fk" FOREIGN KEY ("default_planning_id") REFERENCES "public"."plannings"("id") ON DELETE set null ON UPDATE no action;