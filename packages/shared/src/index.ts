import type { NoteDoc } from "./note-content.js";
import type { NoteKind, NoteSettings } from "./note-kind.js";

export type MemberRole = "owner" | "editor" | "viewer";

export const ROLE_RANK: Record<MemberRole, number> = {
  viewer: 1,
  editor: 2,
  owner: 3,
};

export function canRead(role: MemberRole | null | undefined): boolean {
  return !!role && ROLE_RANK[role] >= ROLE_RANK.viewer;
}

export function canWrite(role: MemberRole | null | undefined): boolean {
  return !!role && ROLE_RANK[role] >= ROLE_RANK.editor;
}

export function canManage(role: MemberRole | null | undefined): boolean {
  return role === "owner";
}

export type NotificationEventType =
  | "note.invite"
  | "note.invite.accepted"
  | "note.invite.declined"
  | "note.updated"
  | "note.mention"
  | "note.task.remind"
  | "note.task.done"
  | "note.item.remind"
  | "note.item.done"
  | "note.item.scheduled"
  | "note.event.soon"
  | "note.habit.remind";

export type InviteStatus = "pending" | "accepted" | "declined";
export type InviteKind = "user" | "link";

/** One todo listed in a reminder push, with a "mark done" button when completable. */
export interface NotificationTodo {
  id: string;
  title: string;
  /** `item` is a `note_items` row; `task` is a TipTap checkbox in a text note. */
  source: "item" | "task";
  completable?: boolean;
}

/** Telegram inline keyboards get cramped past this many "done" buttons. */
export const NOTIFICATION_TODO_LIMIT = 8;

export interface NotificationJobPayload {
  type: NotificationEventType;
  noteId: string;
  noteTitle: string;
  actorId: string;
  actorName: string;
  targetTelegramIds: string[];
  inviteToken?: string;
  mentionSnippet?: string;
  taskText?: string;
  /** Item the notification is about, used to deep-link into the note. */
  itemId?: string;
  /** TipTap task id, used to mark the checkbox done from Telegram. */
  taskId?: string;
  /** Several todos in one reminder. The first also fills `itemId` / `taskText`. */
  todos?: NotificationTodo[];
  /** Localised due date already formatted for the recipient. */
  dueLabel?: string;
}

export const QUEUE_NOTIFICATIONS = "notifications";

export const LOGIN_TICKET_PREFIX = "tg-notes:login:";
export const LOGIN_TICKET_TTL_SECONDS = 5 * 60;

export type LoginTicketUser = {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
};

export type LoginTicket =
  | { status: "pending"; next?: string }
  | { status: "confirmed"; next?: string; user: LoginTicketUser };

export function loginTicketKey(token: string) {
  return `${LOGIN_TICKET_PREFIX}${token}`;
}

export interface PublicUser {
  id: string;
  telegramId: string;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
}

export type NotesFilter = "all" | "personal" | "shared";

export type {
  ExtractedTask,
  NoteContentNode,
  NoteDoc,
  NoteMark,
} from "./note-content.js";
export {
  EMPTY_NOTE_DOC,
  NOTE_CONTENT_MAX_CHARS,
  extractPlainText,
  extractTasks,
  isNoteDoc,
  notePreview,
  parseNoteContent,
  serializeNoteContent,
  withTaskIds,
  withTasksChecked,
} from "./note-content.js";

export type {
  CollectionStatusDef,
  NoteChart,
  NoteEngine,
  NoteItemsSpec,
  NoteKind,
  NoteSettings,
  NoteTemplateSpec,
} from "./note-kind.js";
export {
  DEFAULT_COLLECTION_STATUSES,
  DEFAULT_CURRENCY,
  DEFAULT_NOTE_KIND,
  NOTE_KINDS,
  NOTE_TEMPLATES,
  defaultSettings,
  isNoteKind,
  parseNoteSettings,
  statusesOf,
  templateOf,
  usesEngine,
} from "./note-kind.js";

export type {
  NoteItemData,
  NoteItemDataInput,
  NoteItemDto,
  TrackPeriod,
} from "./note-item.js";
export {
  ITEM_STATUS_DONE,
  ITEM_STATUS_OPEN,
  ITEM_TITLE_MAX,
  isItemDone,
  mergeItemData,
  parseItemData,
  sortItemTree,
} from "./note-item.js";

export type {
  AccountInterest,
  AccountInterestInput,
  InterestPayout,
  CategoryIconKey,
  CategoryKind,
  NoteAccountDto,
  NoteCategoryDto,
  NoteRecordDto,
  RecordAccountTotalDto,
  RecordBucketDto,
  RecordCategoryTotalDto,
  RecordGroupBy,
  RecordMemberTotalDto,
  RecordSeriesDto,
  RecordSource,
  RecordSummaryDto,
  SeededCategoryKey,
} from "./note-record.js";
export {
  CATEGORY_COLORS,
  CATEGORY_ICON_KEYS,
  CATEGORY_KINDS,
  DEFAULT_ACCOUNTS,
  DEFAULT_CATEGORY_APPEARANCE,
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  RECORD_GROUP_BY,
  SEEDED_CATEGORY_KEYS,
  categoryColor,
  formatAmount,
  interestRecordData,
  isCategoryIconKey,
  isCategoryKind,
  isRecordGroupBy,
  isSeededCategoryKey,
  parseRecordSource,
  recordKind,
  signedAmount,
} from "./note-record.js";

export type { InterestLedgerRow, InterestPlan, InterestPosting } from "./account-interest.js";
export {
  INTEREST_DAYS_IN_YEAR,
  INTEREST_PAYOUTS,
  MAX_INTEREST_POSTINGS,
  calendarDayInZone,
  dailyInterest,
  instantAtLocalNoon,
  interestMayNeedAccrual,
  isCalendarDay,
  isInterestPayout,
  parseAccountInterest,
  parseAccountInterestInput,
  planInterest,
  shiftCalendarDay,
  withPostedUntil,
} from "./account-interest.js";

export type { NoteReminderDto, ReminderFreq, ReminderRule } from "./reminder.js";
export {
  DEFAULT_REMINDER_TIME,
  MAX_LEAD_MINUTES,
  REMINDER_FREQS,
  computeNextRun,
  isRecurring,
  isReminderFreq,
  parseReminderRule,
  safeTimezone,
} from "./reminder.js";

export {
  comparePositions,
  initialPositions,
  positionBetween,
} from "./position.js";

export interface NoteDto {
  id: string;
  title: string;
  kind: NoteKind;
  settings: NoteSettings;
  content: NoteDoc;
  preview: string;
  ownerId: string;
  role: MemberRole;
  createdAt: string;
  updatedAt: string;
  memberCount: number;
}

export interface NoteMemberDto {
  userId: string;
  role: MemberRole | string;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
}

export interface TaskReminderDto {
  taskId: string;
  assigneeId: string;
  remindedById: string;
}

export interface NoteDetailDto extends NoteDto {
  members: NoteMemberDto[];
  reminders: TaskReminderDto[];
}

export interface InviteDto {
  token: string;
  noteId: string;
  noteTitle: string;
  role: MemberRole;
  status: InviteStatus;
  kind: InviteKind;
  expiresAt: string | null;
  invitedUserId: string | null;
  invitedName: string | null;
  invitedUsername: string | null;
  createdByName: string | null;
  canRespond: boolean;
  alreadyMember: boolean;
}

export interface CreatedInviteDto extends InviteDto {
  id: string;
  webLink: string;
  deepLink: string;
  notified: boolean;
}

export interface NoteInviteListItemDto {
  id: string;
  token: string;
  role: MemberRole;
  status: InviteStatus;
  kind: InviteKind;
  invitedUserId: string | null;
  invitedName: string | null;
  invitedUsername: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface InviteCandidateDto {
  id: string;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  invited: boolean;
}

export interface CreateInvitePayload {
  role?: "editor" | "viewer";
  kind?: InviteKind;
  userId?: string;
  username?: string;
  expiresInHours?: number;
}
