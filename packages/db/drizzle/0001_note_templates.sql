CREATE TYPE "public"."note_kind" AS ENUM('text', 'todo', 'shopping', 'events', 'collection', 'journal', 'finance', 'metrics', 'habits');--> statement-breakpoint
CREATE TABLE "note_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text,
	"icon" text,
	"position" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"parent_id" uuid,
	"category_id" uuid,
	"position" text NOT NULL,
	"title" text DEFAULT '' NOT NULL,
	"body" text,
	"status" text DEFAULT 'open' NOT NULL,
	"checked_at" timestamp with time zone,
	"due_at" timestamp with time zone,
	"all_day" boolean DEFAULT false NOT NULL,
	"assignee_id" uuid,
	"created_by_id" uuid NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"item_id" uuid,
	"category_id" uuid,
	"occurred_at" timestamp with time zone NOT NULL,
	"amount" numeric(14, 4) DEFAULT '0' NOT NULL,
	"comment" text,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_reminder_targets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reminder_id" uuid NOT NULL,
	"user_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "note_reminders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"item_id" uuid,
	"rule" jsonb NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"next_run_at" timestamp with time zone,
	"last_run_at" timestamp with time zone,
	"active" boolean DEFAULT true NOT NULL,
	"failure_count" integer DEFAULT 0 NOT NULL,
	"created_by_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "notes" ADD COLUMN "kind" "note_kind" DEFAULT 'text' NOT NULL;--> statement-breakpoint
ALTER TABLE "notes" ADD COLUMN "settings" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "timezone" text;--> statement-breakpoint
ALTER TABLE "note_categories" ADD CONSTRAINT "note_categories_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_items" ADD CONSTRAINT "note_items_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_items" ADD CONSTRAINT "note_items_parent_id_note_items_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."note_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_items" ADD CONSTRAINT "note_items_category_id_note_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."note_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_items" ADD CONSTRAINT "note_items_assignee_id_users_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_items" ADD CONSTRAINT "note_items_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_records" ADD CONSTRAINT "note_records_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_records" ADD CONSTRAINT "note_records_item_id_note_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."note_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_records" ADD CONSTRAINT "note_records_category_id_note_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."note_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_records" ADD CONSTRAINT "note_records_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminder_targets" ADD CONSTRAINT "note_reminder_targets_reminder_id_note_reminders_id_fk" FOREIGN KEY ("reminder_id") REFERENCES "public"."note_reminders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminder_targets" ADD CONSTRAINT "note_reminder_targets_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminders" ADD CONSTRAINT "note_reminders_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminders" ADD CONSTRAINT "note_reminders_item_id_note_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."note_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminders" ADD CONSTRAINT "note_reminders_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_categories_note_id_idx" ON "note_categories" USING btree ("note_id","position");--> statement-breakpoint
CREATE INDEX "note_items_note_position_idx" ON "note_items" USING btree ("note_id","position");--> statement-breakpoint
CREATE INDEX "note_items_note_due_idx" ON "note_items" USING btree ("note_id","due_at");--> statement-breakpoint
CREATE INDEX "note_items_parent_idx" ON "note_items" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "note_records_note_occurred_idx" ON "note_records" USING btree ("note_id","occurred_at");--> statement-breakpoint
CREATE INDEX "note_records_note_category_idx" ON "note_records" USING btree ("note_id","category_id");--> statement-breakpoint
CREATE INDEX "note_records_item_occurred_idx" ON "note_records" USING btree ("item_id","occurred_at");--> statement-breakpoint
CREATE UNIQUE INDEX "note_reminder_targets_uidx" ON "note_reminder_targets" USING btree ("reminder_id","user_id");--> statement-breakpoint
CREATE INDEX "note_reminder_targets_reminder_idx" ON "note_reminder_targets" USING btree ("reminder_id");--> statement-breakpoint
CREATE INDEX "note_reminders_due_idx" ON "note_reminders" USING btree ("active","next_run_at");--> statement-breakpoint
CREATE INDEX "note_reminders_note_id_idx" ON "note_reminders" USING btree ("note_id");--> statement-breakpoint
CREATE INDEX "note_reminders_item_id_idx" ON "note_reminders" USING btree ("item_id");