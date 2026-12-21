import { MAX_LEAD_MINUTES, REMINDER_FREQS } from "@tg-notes/shared";
import { z } from "zod";

export const ruleSchema = z
  .object({
    freq: z.enum(REMINDER_FREQS as [string, ...string[]]),
    at: z.string().datetime().optional(),
    leadMinutes: z.number().int().min(0).max(MAX_LEAD_MINUTES).optional(),
    time: z
      .string()
      .regex(/^\d{1,2}:\d{2}$/)
      .optional(),
    interval: z.number().int().min(1).max(365).optional(),
    byWeekday: z.array(z.number().int().min(0).max(6)).max(7).optional(),
    byMonthDay: z.array(z.number().int().min(1).max(31)).max(31).optional(),
    anchor: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .refine((rule) => rule.freq !== "once" || Boolean(rule.at), {
    message: "A one-off reminder needs a date and time",
  })
  .refine((rule) => rule.freq !== "before" || rule.leadMinutes !== undefined, {
    message: "A lead-time reminder needs how long before",
  });
