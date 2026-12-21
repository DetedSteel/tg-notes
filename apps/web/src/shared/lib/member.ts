import type { NoteMemberDto } from "@tg-notes/shared";

/** How a note member is named in lists, pickers and filters. */
export function memberLabel(member: NoteMemberDto): string {
  const full = [member.firstName, member.lastName].filter(Boolean).join(" ");
  return full || member.username || "—";
}
