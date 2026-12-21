CREATE TYPE "public"."invite_status" AS ENUM('pending', 'accepted', 'declined');--> statement-breakpoint
ALTER TABLE "note_invites" ADD COLUMN "invited_user_id" uuid;--> statement-breakpoint
ALTER TABLE "note_invites" ADD COLUMN "invited_telegram_id" text;--> statement-breakpoint
ALTER TABLE "note_invites" ADD COLUMN "status" "invite_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "note_invites" ADD COLUMN "responded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "note_invites" ADD CONSTRAINT "note_invites_invited_user_id_users_id_fk" FOREIGN KEY ("invited_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_invites_invited_user_id_idx" ON "note_invites" USING btree ("invited_user_id");--> statement-breakpoint
CREATE INDEX "note_invites_invited_telegram_id_idx" ON "note_invites" USING btree ("invited_telegram_id");--> statement-breakpoint
CREATE UNIQUE INDEX "note_invites_pending_user_uidx" ON "note_invites" USING btree ("note_id","invited_user_id") WHERE "note_invites"."status" = 'pending' AND "note_invites"."invited_user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "note_invites_pending_telegram_uidx" ON "note_invites" USING btree ("note_id","invited_telegram_id") WHERE "note_invites"."status" = 'pending' AND "note_invites"."invited_telegram_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "users_username_idx" ON "users" USING btree ("username");
