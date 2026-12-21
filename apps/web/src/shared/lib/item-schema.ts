import { z } from "zod";

/**
 * Template-specific item fields. Kept permissive on purpose: a note can switch
 * which fields it uses, and unknown keys are simply dropped by `parseItemData`.
 * `null` is accepted everywhere so the UI can clear a field it once set.
 */
export const itemDataSchema = z.object({
  qty: z.number().finite().min(0).max(1_000_000).nullable().optional(),
  unit: z.string().max(20).nullable().optional(),
  rating: z.number().int().min(0).max(5).nullable().optional(),
  url: z.string().url().max(2000).nullable().optional(),
  mood: z.string().max(40).nullable().optional(),
  location: z.string().max(200).nullable().optional(),
  target: z.number().int().min(1).max(1000).nullable().optional(),
  period: z.enum(["day", "week", "month"]).nullable().optional(),
  goal: z.number().finite().nullable().optional(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .nullable()
    .optional(),
});

export type ItemDataInput = z.infer<typeof itemDataSchema>;
