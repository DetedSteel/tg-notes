ALTER TABLE "note_categories" ADD COLUMN "kind" text DEFAULT 'expense' NOT NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#38b26b', "icon" = 'cart' WHERE "name" = '@groceries' AND "icon" IS NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#e8734a', "icon" = 'cafe' WHERE "name" = '@cafe' AND "icon" IS NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#2481cc', "icon" = 'car' WHERE "name" = '@transport' AND "icon" IS NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#e5b53c', "icon" = 'home' WHERE "name" = '@home' AND "icon" IS NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#e2607f', "icon" = 'heart' WHERE "name" = '@health' AND "icon" IS NULL;--> statement-breakpoint
UPDATE "note_categories" SET "color" = '#b967d6', "icon" = 'smile' WHERE "name" = '@fun' AND "icon" IS NULL;--> statement-breakpoint
INSERT INTO "note_categories" ("note_id", "name", "kind", "color", "icon", "position")
SELECT n."id", v."name", 'income', v."color", v."icon", v."position"
  FROM "notes" n
  CROSS JOIN (
    VALUES
      ('@salary', '#38b26b', 'wallet', 'a'),
      ('@freelance', '#2481cc', 'briefcase', 'c'),
      ('@gifts', '#b967d6', 'gift', 'e'),
      ('@investments', '#e5b53c', 'chart', 'g')
  ) AS v("name", "color", "icon", "position")
 WHERE n."kind" = 'finance'
   AND NOT EXISTS (
     SELECT 1 FROM "note_categories" c
      WHERE c."note_id" = n."id" AND c."name" = v."name"
   );
