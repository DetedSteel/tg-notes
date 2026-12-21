CREATE TABLE "note_reminder_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reminder_id" uuid NOT NULL,
	"item_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "note_reminder_items" ADD CONSTRAINT "note_reminder_items_reminder_id_note_reminders_id_fk" FOREIGN KEY ("reminder_id") REFERENCES "public"."note_reminders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "note_reminder_items" ADD CONSTRAINT "note_reminder_items_item_id_note_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."note_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "note_reminder_items_uidx" ON "note_reminder_items" USING btree ("reminder_id","item_id");--> statement-breakpoint
CREATE INDEX "note_reminder_items_reminder_idx" ON "note_reminder_items" USING btree ("reminder_id");--> statement-breakpoint
CREATE INDEX "note_reminder_items_item_idx" ON "note_reminder_items" USING btree ("item_id");
--> statement-breakpoint
INSERT INTO "note_reminder_items" ("reminder_id", "item_id")
SELECT "id", "item_id" FROM "note_reminders" WHERE "item_id" IS NOT NULL;