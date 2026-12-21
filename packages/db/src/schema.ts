import {
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  index,
  pgEnum,
  jsonb,
  boolean,
  numeric,
  integer,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const memberRoleEnum = pgEnum("member_role", [
  "owner",
  "editor",
  "viewer",
]);

export const inviteStatusEnum = pgEnum("invite_status", [
  "pending",
  "accepted",
  "declined",
]);

export const noteKindEnum = pgEnum("note_kind", [
  "text",
  "todo",
  "shopping",
  "events",
  "collection",
  "journal",
  "finance",
  "metrics",
  "habits",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    telegramId: text("telegram_id").notNull(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name"),
    username: text("username"),
    photoUrl: text("photo_url"),
    timezone: text("timezone"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("users_telegram_id_uidx").on(t.telegramId),
    index("users_username_idx").on(t.username),
  ],
);

export const notes = pgTable(
  "notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    title: text("title").notNull().default("Untitled"),
    kind: noteKindEnum("kind").notNull().default("text"),
    settings: jsonb("settings").notNull().default({}),
    content: text("content").notNull().default(""),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("notes_owner_id_idx").on(t.ownerId)],
);

export const noteMembers = pgTable(
  "note_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: memberRoleEnum("role").notNull().default("viewer"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("note_members_note_user_uidx").on(t.noteId, t.userId),
    index("note_members_user_id_idx").on(t.userId),
  ],
);

export const noteInvites = pgTable(
  "note_invites",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    token: text("token").notNull(),
    role: memberRoleEnum("role").notNull().default("editor"),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    invitedUserId: uuid("invited_user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    invitedTelegramId: text("invited_telegram_id"),
    status: inviteStatusEnum("status").notNull().default("pending"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("note_invites_token_uidx").on(t.token),
    index("note_invites_note_id_idx").on(t.noteId),
    index("note_invites_invited_user_id_idx").on(t.invitedUserId),
    index("note_invites_invited_telegram_id_idx").on(t.invitedTelegramId),
    uniqueIndex("note_invites_pending_user_uidx")
      .on(t.noteId, t.invitedUserId)
      .where(sql`${t.status} = 'pending' AND ${t.invitedUserId} IS NOT NULL`),
    uniqueIndex("note_invites_pending_telegram_uidx")
      .on(t.noteId, t.invitedTelegramId)
      .where(
        sql`${t.status} = 'pending' AND ${t.invitedTelegramId} IS NOT NULL`,
      ),
  ],
);

export const noteTaskReminders = pgTable(
  "note_task_reminders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    taskId: text("task_id").notNull(),
    assigneeId: uuid("assignee_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    remindedById: uuid("reminded_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    completedNotifiedAt: timestamp("completed_notified_at", {
      withTimezone: true,
    }),
  },
  (t) => [
    uniqueIndex("note_task_reminders_note_task_assignee_uidx").on(
      t.noteId,
      t.taskId,
      t.assigneeId,
    ),
    index("note_task_reminders_note_id_idx").on(t.noteId),
  ],
);

export const noteCategories = pgTable(
  "note_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind").notNull().default("expense"),
    color: text("color"),
    icon: text("icon"),
    position: text("position").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("note_categories_note_id_idx").on(t.noteId, t.position)],
);

/**
 * A wallet, card or envelope money moves through. `initialBalance` is what was
 * on it before the note started tracking; remainder is
 * `initialBalance - SUM(amount)` because expenses are stored positive and
 * income negative.
 */
export const noteAccounts = pgTable(
  "note_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    color: text("color"),
    icon: text("icon"),
    initialBalance: numeric("initial_balance", { precision: 14, scale: 4 })
      .notNull()
      .default("0"),
    /**
     * Optional deposit settings: `{ rate, payout, startsOn, endsOn, postedUntil }`.
     * Null means a regular wallet that does not earn interest.
     */
    interest: jsonb("interest"),
    position: text("position").notNull(),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("note_accounts_note_id_idx").on(t.noteId, t.position)],
);

/**
 * One row per list entry: task, shopping line, event, collection card, journal
 * entry, or the definition of a tracked habit/metric. Which columns are used is
 * decided by the template of the owning note.
 */
export const noteItems = pgTable(
  "note_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    parentId: uuid("parent_id").references((): AnyPgColumn => noteItems.id, {
      onDelete: "cascade",
    }),
    categoryId: uuid("category_id").references(() => noteCategories.id, {
      onDelete: "set null",
    }),
    position: text("position").notNull(),
    title: text("title").notNull().default(""),
    body: text("body"),
    status: text("status").notNull().default("open"),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
    dueAt: timestamp("due_at", { withTimezone: true }),
    allDay: boolean("all_day").notNull().default(false),
    assigneeId: uuid("assignee_id").references(() => users.id, {
      onDelete: "set null",
    }),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    data: jsonb("data").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("note_items_note_position_idx").on(t.noteId, t.position),
    index("note_items_note_due_idx").on(t.noteId, t.dueAt),
    index("note_items_parent_idx").on(t.parentId),
  ],
);

/** A number pinned to a moment: an expense, a metric reading, a habit tick. */
export const noteRecords = pgTable(
  "note_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => noteItems.id, {
      onDelete: "cascade",
    }),
    categoryId: uuid("category_id").references(() => noteCategories.id, {
      onDelete: "set null",
    }),
    accountId: uuid("account_id").references(() => noteAccounts.id, {
      onDelete: "set null",
    }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    amount: numeric("amount", { precision: 14, scale: 4 })
      .notNull()
      .default("0"),
    comment: text("comment"),
    data: jsonb("data").notNull().default({}),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("note_records_note_occurred_idx").on(t.noteId, t.occurredAt),
    index("note_records_note_category_idx").on(t.noteId, t.categoryId),
    index("note_records_note_account_idx").on(t.noteId, t.accountId),
    index("note_records_note_author_idx").on(t.noteId, t.createdById),
    index("note_records_item_occurred_idx").on(t.itemId, t.occurredAt),
  ],
);

/**
 * A scheduled notification. `nextRunAt` is the single source of truth for the
 * scheduler; Redis holds no reminder state.
 */
export const noteReminders = pgTable(
  "note_reminders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    noteId: uuid("note_id")
      .notNull()
      .references(() => notes.id, { onDelete: "cascade" }),
    itemId: uuid("item_id").references(() => noteItems.id, {
      onDelete: "cascade",
    }),
    rule: jsonb("rule").notNull(),
    timezone: text("timezone").notNull().default("UTC"),
    nextRunAt: timestamp("next_run_at", { withTimezone: true }),
    lastRunAt: timestamp("last_run_at", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    failureCount: integer("failure_count").notNull().default(0),
    createdById: uuid("created_by_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("note_reminders_due_idx").on(t.active, t.nextRunAt),
    index("note_reminders_note_id_idx").on(t.noteId),
    index("note_reminders_item_id_idx").on(t.itemId),
  ],
);

export const noteReminderItems = pgTable(
  "note_reminder_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reminderId: uuid("reminder_id")
      .notNull()
      .references(() => noteReminders.id, { onDelete: "cascade" }),
    itemId: uuid("item_id")
      .notNull()
      .references(() => noteItems.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("note_reminder_items_uidx").on(t.reminderId, t.itemId),
    index("note_reminder_items_reminder_idx").on(t.reminderId),
    index("note_reminder_items_item_idx").on(t.itemId),
  ],
);

export const noteReminderTargets = pgTable(
  "note_reminder_targets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reminderId: uuid("reminder_id")
      .notNull()
      .references(() => noteReminders.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
  },
  (t) => [
    uniqueIndex("note_reminder_targets_uidx").on(t.reminderId, t.userId),
    index("note_reminder_targets_reminder_idx").on(t.reminderId),
  ],
);

export const usersRelations = relations(users, ({ many }) => ({
  ownedNotes: many(notes),
  memberships: many(noteMembers),
  taskAssignments: many(noteTaskReminders, { relationName: "taskAssignee" }),
  taskRemindersSent: many(noteTaskReminders, {
    relationName: "taskRemindedBy",
  }),
  assignedItems: many(noteItems, { relationName: "itemAssignee" }),
  reminderTargets: many(noteReminderTargets),
  createdInvites: many(noteInvites, { relationName: "inviteCreatedBy" }),
  receivedInvites: many(noteInvites, { relationName: "inviteInvitedUser" }),
}));

export const notesRelations = relations(notes, ({ one, many }) => ({
  owner: one(users, {
    fields: [notes.ownerId],
    references: [users.id],
  }),
  members: many(noteMembers),
  invites: many(noteInvites),
  taskReminders: many(noteTaskReminders),
  items: many(noteItems),
  categories: many(noteCategories),
  accounts: many(noteAccounts),
  records: many(noteRecords),
  reminders: many(noteReminders),
}));

export const noteItemsRelations = relations(noteItems, ({ one, many }) => ({
  note: one(notes, {
    fields: [noteItems.noteId],
    references: [notes.id],
  }),
  parent: one(noteItems, {
    fields: [noteItems.parentId],
    references: [noteItems.id],
    relationName: "itemParent",
  }),
  children: many(noteItems, { relationName: "itemParent" }),
  category: one(noteCategories, {
    fields: [noteItems.categoryId],
    references: [noteCategories.id],
  }),
  assignee: one(users, {
    fields: [noteItems.assigneeId],
    references: [users.id],
    relationName: "itemAssignee",
  }),
  records: many(noteRecords),
  reminders: many(noteReminders),
  reminderLinks: many(noteReminderItems),
}));

export const noteCategoriesRelations = relations(
  noteCategories,
  ({ one, many }) => ({
    note: one(notes, {
      fields: [noteCategories.noteId],
      references: [notes.id],
    }),
    records: many(noteRecords),
    items: many(noteItems),
  }),
);

export const noteAccountsRelations = relations(
  noteAccounts,
  ({ one, many }) => ({
    note: one(notes, {
      fields: [noteAccounts.noteId],
      references: [notes.id],
    }),
    records: many(noteRecords),
  }),
);

export const noteRecordsRelations = relations(noteRecords, ({ one }) => ({
  note: one(notes, {
    fields: [noteRecords.noteId],
    references: [notes.id],
  }),
  item: one(noteItems, {
    fields: [noteRecords.itemId],
    references: [noteItems.id],
  }),
  category: one(noteCategories, {
    fields: [noteRecords.categoryId],
    references: [noteCategories.id],
  }),
  account: one(noteAccounts, {
    fields: [noteRecords.accountId],
    references: [noteAccounts.id],
  }),
  createdBy: one(users, {
    fields: [noteRecords.createdById],
    references: [users.id],
  }),
}));

export const noteRemindersRelations = relations(
  noteReminders,
  ({ one, many }) => ({
    note: one(notes, {
      fields: [noteReminders.noteId],
      references: [notes.id],
    }),
    item: one(noteItems, {
      fields: [noteReminders.itemId],
      references: [noteItems.id],
    }),
    createdBy: one(users, {
      fields: [noteReminders.createdById],
      references: [users.id],
    }),
    targets: many(noteReminderTargets),
    linkedItems: many(noteReminderItems),
  }),
);

export const noteReminderItemsRelations = relations(
  noteReminderItems,
  ({ one }) => ({
    reminder: one(noteReminders, {
      fields: [noteReminderItems.reminderId],
      references: [noteReminders.id],
    }),
    item: one(noteItems, {
      fields: [noteReminderItems.itemId],
      references: [noteItems.id],
    }),
  }),
);

export const noteReminderTargetsRelations = relations(
  noteReminderTargets,
  ({ one }) => ({
    reminder: one(noteReminders, {
      fields: [noteReminderTargets.reminderId],
      references: [noteReminders.id],
    }),
    user: one(users, {
      fields: [noteReminderTargets.userId],
      references: [users.id],
    }),
  }),
);

export const noteMembersRelations = relations(noteMembers, ({ one }) => ({
  note: one(notes, {
    fields: [noteMembers.noteId],
    references: [notes.id],
  }),
  user: one(users, {
    fields: [noteMembers.userId],
    references: [users.id],
  }),
}));

export const noteInvitesRelations = relations(noteInvites, ({ one }) => ({
  note: one(notes, {
    fields: [noteInvites.noteId],
    references: [notes.id],
  }),
  createdBy: one(users, {
    fields: [noteInvites.createdById],
    references: [users.id],
    relationName: "inviteCreatedBy",
  }),
  invitedUser: one(users, {
    fields: [noteInvites.invitedUserId],
    references: [users.id],
    relationName: "inviteInvitedUser",
  }),
}));

export const noteTaskRemindersRelations = relations(
  noteTaskReminders,
  ({ one }) => ({
    note: one(notes, {
      fields: [noteTaskReminders.noteId],
      references: [notes.id],
    }),
    assignee: one(users, {
      fields: [noteTaskReminders.assigneeId],
      references: [users.id],
      relationName: "taskAssignee",
    }),
    remindedBy: one(users, {
      fields: [noteTaskReminders.remindedById],
      references: [users.id],
      relationName: "taskRemindedBy",
    }),
  }),
);
