CREATE TABLE "note_accounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"note_id" uuid NOT NULL,
	"name" text NOT NULL,
	"color" text,
	"icon" text,
	"initial_balance" numeric(14, 4) DEFAULT '0' NOT NULL,
	"position" text NOT NULL,
	"archived_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "note_records" ADD COLUMN "account_id" uuid;--> statement-breakpoint
ALTER TABLE "note_accounts" ADD CONSTRAINT "note_accounts_note_id_notes_id_fk" FOREIGN KEY ("note_id") REFERENCES "public"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_accounts_note_id_idx" ON "note_accounts" USING btree ("note_id","position");--> statement-breakpoint
ALTER TABLE "note_records" ADD CONSTRAINT "note_records_account_id_note_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."note_accounts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_records_note_account_idx" ON "note_records" USING btree ("note_id","account_id");--> statement-breakpoint
CREATE INDEX "note_records_note_author_idx" ON "note_records" USING btree ("note_id","created_by_id");