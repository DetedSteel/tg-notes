import {
  isCategoryKind,
  isNoteKind,
  notePreview,
  parseAccountInterest,
  parseItemData,
  parseNoteContent,
  parseNoteSettings,
  parseRecordSource,
  parseReminderRule,
  type MemberRole,
  type NoteAccountDto,
  type NoteCategoryDto,
  type NoteDoc,
  type NoteItemDto,
  type NoteKind,
  type NoteMemberDto,
  type NoteRecordDto,
  type NoteReminderDto,
  type TaskReminderDto,
} from "@tg-notes/shared";

type StoredNote = {
  id: string;
  title: string;
  kind: string;
  settings: unknown;
  content: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
};

export function toNoteDto(
  note: StoredNote,
  role: string,
  memberCount: number,
) {
  const kind: NoteKind = isNoteKind(note.kind) ? note.kind : "text";
  const content = parseNoteContent(note.content);
  return {
    id: note.id,
    title: note.title,
    kind,
    settings: parseNoteSettings(note.settings),
    content,
    // Non-text templates render their own preview from items/records, so the
    // document preview would just be an empty string there.
    preview: kind === "text" ? notePreview(content) : "",
    ownerId: note.ownerId,
    role: role as MemberRole,
    createdAt: note.createdAt.toISOString(),
    updatedAt: note.updatedAt.toISOString(),
    memberCount,
  };
}

export function toMemberDto(member: {
  userId: string;
  role: string;
  user: {
    firstName: string;
    lastName: string | null;
    username: string | null;
    photoUrl: string | null;
  };
}): NoteMemberDto {
  return {
    userId: member.userId,
    role: member.role,
    firstName: member.user.firstName,
    lastName: member.user.lastName,
    username: member.user.username,
    photoUrl: member.user.photoUrl,
  };
}

export function toReminderDto(row: {
  taskId: string;
  assigneeId: string;
  remindedById: string;
}): TaskReminderDto {
  return {
    taskId: row.taskId,
    assigneeId: row.assigneeId,
    remindedById: row.remindedById,
  };
}

export function toNoteDetailDto(
  note: StoredNote,
  role: string,
  members: Array<Parameters<typeof toMemberDto>[0]>,
  reminders: Array<Parameters<typeof toReminderDto>[0]>,
) {
  return {
    ...toNoteDto(note, role, members.length),
    members: members.map(toMemberDto),
    reminders: reminders.map(toReminderDto),
  };
}

type StoredItem = {
  id: string;
  noteId: string;
  parentId: string | null;
  categoryId: string | null;
  position: string;
  title: string;
  body: string | null;
  status: string;
  checkedAt: Date | null;
  dueAt: Date | null;
  allDay: boolean;
  assigneeId: string | null;
  createdById: string;
  data: unknown;
  createdAt: Date;
  updatedAt: Date;
};

export function toItemDto(item: StoredItem): NoteItemDto {
  return {
    id: item.id,
    noteId: item.noteId,
    parentId: item.parentId,
    categoryId: item.categoryId,
    position: item.position,
    title: item.title,
    body: item.body ? parseNoteContent(item.body) : null,
    status: item.status,
    checkedAt: item.checkedAt?.toISOString() ?? null,
    dueAt: item.dueAt?.toISOString() ?? null,
    allDay: item.allDay,
    assigneeId: item.assigneeId,
    createdById: item.createdById,
    data: parseItemData(item.data),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

type StoredCategory = {
  id: string;
  noteId: string;
  name: string;
  kind?: string | null;
  color: string | null;
  icon: string | null;
  position: string;
  archivedAt: Date | null;
};

export function toCategoryDto(category: StoredCategory): NoteCategoryDto {
  return {
    id: category.id,
    noteId: category.noteId,
    name: category.name,
    kind: isCategoryKind(category.kind) ? category.kind : "expense",
    color: category.color,
    icon: category.icon,
    position: category.position,
    archivedAt: category.archivedAt?.toISOString() ?? null,
  };
}

type StoredAccount = StoredCategory & {
  initialBalance: string;
  interest?: unknown;
};

export function toAccountDto(
  account: StoredAccount,
  pendingInterest = 0,
): NoteAccountDto {
  return {
    id: account.id,
    noteId: account.noteId,
    name: account.name,
    color: account.color,
    icon: account.icon,
    initialBalance: Number(account.initialBalance),
    interest: parseAccountInterest(account.interest),
    pendingInterest,
    position: account.position,
    archivedAt: account.archivedAt?.toISOString() ?? null,
  };
}

type StoredRecord = {
  id: string;
  noteId: string;
  itemId: string | null;
  categoryId: string | null;
  accountId: string | null;
  occurredAt: Date;
  amount: string;
  comment: string | null;
  data?: unknown;
  createdById: string;
  createdAt: Date;
};

export function toRecordDto(record: StoredRecord): NoteRecordDto {
  return {
    id: record.id,
    noteId: record.noteId,
    itemId: record.itemId,
    categoryId: record.categoryId,
    accountId: record.accountId,
    occurredAt: record.occurredAt.toISOString(),
    // `numeric` comes back as a string to keep precision; the API speaks numbers.
    amount: Number(record.amount),
    comment: record.comment,
    source: parseRecordSource(record.data),
    createdById: record.createdById,
    createdAt: record.createdAt.toISOString(),
  };
}

type StoredReminder = {
  id: string;
  noteId: string;
  itemId: string | null;
  rule: unknown;
  timezone: string;
  nextRunAt: Date | null;
  lastRunAt: Date | null;
  active: boolean;
  createdById: string;
  createdAt: Date;
};

export function toReminderScheduleDto(
  reminder: StoredReminder,
  targetUserIds: string[],
  itemIds: string[] = reminder.itemId ? [reminder.itemId] : [],
): NoteReminderDto {
  return {
    id: reminder.id,
    noteId: reminder.noteId,
    itemId: reminder.itemId,
    itemIds,
    rule: parseReminderRule(reminder.rule) ?? { freq: "once" },
    timezone: reminder.timezone,
    nextRunAt: reminder.nextRunAt?.toISOString() ?? null,
    lastRunAt: reminder.lastRunAt?.toISOString() ?? null,
    active: reminder.active,
    createdById: reminder.createdById,
    targetUserIds,
    createdAt: reminder.createdAt.toISOString(),
  };
}

export type { NoteDoc };
