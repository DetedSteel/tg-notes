import { config } from "dotenv";
import { resolve } from "node:path";
import { Bot, InlineKeyboard } from "grammy";
import { Queue, Worker } from "bullmq";
import { Redis } from "ioredis";
import {
  QUEUE_NOTIFICATIONS,
  type NotificationJobPayload,
  type NotificationTodo,
} from "@tg-notes/shared";
import { confirmLoginTicket } from "./login-tickets.js";
import { startScheduler } from "./scheduler.js";
import { upsertBotUser } from "./users.js";
import { completeTodo } from "./complete.js";
import {
  doneItemCallback,
  doneTaskCallback,
  parseDoneCallback,
} from "./callback.js";

config({ path: resolve(process.cwd(), "../../.env") });
config({ path: resolve(process.cwd(), ".env") });

const token = process.env.TELEGRAM_BOT_TOKEN;
const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const appUrl = process.env.APP_URL ?? "http://localhost:3000";

if (!token || token.includes("ABC-DEF")) {
  console.warn(
    "[bot] TELEGRAM_BOT_TOKEN is missing or placeholder — bot will not start until set.",
  );
}

function noteUrl(job: {
  noteId: string;
  inviteToken?: string;
  itemId?: string;
}) {
  if (job.inviteToken) {
    return `${appUrl}/invite/${job.inviteToken}`;
  }
  // Deep link straight to the row the notification is about.
  return job.itemId
    ? `${appUrl}/notes/${job.noteId}?item=${job.itemId}`
    : `${appUrl}/notes/${job.noteId}`;
}

function listedTodos(job: NotificationJobPayload): NotificationTodo[] {
  if (job.todos?.length) return job.todos;
  if (job.taskText && job.taskId) {
    return [
      {
        id: job.taskId,
        title: job.taskText,
        source: "task",
        completable: true,
      },
    ];
  }
  if (job.taskText && job.itemId) {
    return [
      {
        id: job.itemId,
        title: job.taskText,
        source: "item",
        completable: true,
      },
    ];
  }
  return [];
}

function whatLabel(job: NotificationJobPayload) {
  const todos = listedTodos(job);
  if (!todos.length) {
    return job.taskText ? `:\n${job.taskText}` : "";
  }
  if (todos.length === 1) return `:\n${todos[0].title}`;
  return `:\n${todos.map((todo, index) => `${index + 1}. ${todo.title}`).join("\n")}`;
}

function dueSuffix(job: NotificationJobPayload) {
  if (!job.dueLabel) return "";
  const date = new Date(job.dueLabel);
  if (Number.isNaN(date.getTime())) return "";
  return `\n\nНачало: ${date.toLocaleString("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  })}`;
}

function buildMessage(job: NotificationJobPayload): string {
  switch (job.type) {
    case "note.invite":
      return `${job.actorName} пригласил(а) вас в заметку «${job.noteTitle}». Откройте, чтобы принять или отклонить.`;
    case "note.invite.accepted":
      return `${job.actorName} принял(а) приглашение в заметку «${job.noteTitle}»`;
    case "note.invite.declined":
      return `${job.actorName} отклонил(а) приглашение в заметку «${job.noteTitle}»`;
    case "note.updated":
      return `${job.actorName} обновил(а) заметку «${job.noteTitle}»`;
    case "note.mention":
      return `${job.actorName} упомянул(а) вас в «${job.noteTitle}»${
        job.mentionSnippet ? `\n\n${job.mentionSnippet}` : ""
      }`;
    case "note.task.remind":
      return `${job.actorName} просит вас сделать дело в «${job.noteTitle}»${whatLabel(job)}`;
    case "note.task.done":
      return `${job.actorName} отметил(а) дело выполненным в «${job.noteTitle}»${whatLabel(job)}`;
    case "note.item.remind":
      return job.actorName
        ? `${job.actorName} назначил(а) вам дело в «${job.noteTitle}»${whatLabel(job)}`
        : `Напоминание по заметке «${job.noteTitle}»${whatLabel(job)}`;
    case "note.item.done":
      return `${job.actorName} отметил(а) выполненным ваше дело в «${job.noteTitle}»${whatLabel(job)}`;
    case "note.item.scheduled":
      return `Напоминание по заметке «${job.noteTitle}»${whatLabel(job)}`;
    case "note.event.soon":
      return `Скоро событие в «${job.noteTitle}»${whatLabel(job)}${dueSuffix(job)}`;
    case "note.habit.remind":
      return `Пора отметить привычку в «${job.noteTitle}»${whatLabel(job)}`;
    default:
      return `Обновление по заметке «${job.noteTitle}»`;
  }
}

function truncateButton(title: string) {
  const trimmed = title.trim() || "Дело";
  return trimmed.length > 40 ? `${trimmed.slice(0, 39)}…` : trimmed;
}

function isReminder(type: NotificationJobPayload["type"]) {
  return (
    type === "note.task.remind" ||
    type === "note.item.remind" ||
    type === "note.item.scheduled"
  );
}

function buildKeyboard(job: NotificationJobPayload) {
  const keyboard = new InlineKeyboard();
  const url = noteUrl(job);

  if (isReminder(job.type)) {
    for (const todo of listedTodos(job)) {
      if (todo.completable === false) continue;
      const data =
        todo.source === "task"
          ? doneTaskCallback(job.noteId, todo.id)
          : doneItemCallback(todo.id);
      keyboard.text(`✅ ${truncateButton(todo.title)}`, data).row();
    }
  }

  keyboard.webApp("Открыть", url).url("В браузере", url);
  return keyboard;
}

const CALLBACK_REPLIES: Record<string, string> = {
  done: "Отмечено",
  already: "Уже отмечено",
  auth: "Сначала напишите боту /start",
  forbidden: "Нет прав отметить это дело",
  missing: "Дело не найдено",
  unavailable: "Сейчас не получилось отметить",
};

async function main() {
  if (!token || token.includes("ABC-DEF")) {
    console.log("[bot] Waiting for a valid TELEGRAM_BOT_TOKEN...");
    setInterval(() => {}, 60_000);
    return;
  }

  const bot = new Bot(token);
  const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

  bot.command("start", async (ctx) => {
    const payload = ctx.match?.trim();
    const from = ctx.from;
    if (from) {
      try {
        await upsertBotUser(from);
      } catch (err) {
        console.error(
          "[bot] failed to upsert user:",
          err instanceof Error ? err.message : err,
        );
      }
    }

    if (payload?.startsWith("login_")) {
      const loginToken = payload.slice("login_".length);
      const from = ctx.from;
      if (!from) {
        await ctx.reply("Не удалось определить пользователя Telegram.");
        return;
      }

      const ok = await confirmLoginTicket(connection, loginToken, {
        id: from.id,
        first_name: from.first_name,
        last_name: from.last_name,
        username: from.username,
      });

      if (!ok) {
        await ctx.reply(
          "Ссылка для входа устарела или уже использована. Вернитесь на сайт и нажмите «Войти через Telegram» ещё раз.",
        );
        return;
      }

      const backUrl = `${appUrl.replace(/\/$/, "")}/login?login_token=${loginToken}`;
      await ctx.reply(
        "Вход подтверждён. Вернитесь в браузер — страница войдёт сама. Если нет, нажмите кнопку ниже.",
        {
          reply_markup: new InlineKeyboard().url("Вернуться на сайт", backUrl),
        },
      );
      return;
    }

    const keyboard = new InlineKeyboard().webApp(
      "Открыть заметки",
      payload?.startsWith("invite_")
        ? `${appUrl}/invite/${payload.replace("invite_", "")}`
        : appUrl,
    );

    await ctx.reply(
      payload?.startsWith("invite_")
        ? "Вас пригласили в совместную заметку. Откройте приложение, чтобы принять или отклонить приглашение."
        : "Добро пожаловать в TG Notes — совместные заметки в Telegram.",
      { reply_markup: keyboard },
    );
  });

  const notifyQueue = new Queue<NotificationJobPayload>(QUEUE_NOTIFICATIONS, {
    connection,
  });

  bot.on("callback_query:data", async (ctx) => {
    const parsed = parseDoneCallback(ctx.callbackQuery.data);
    if (!parsed) {
      await ctx.answerCallbackQuery();
      return;
    }

    const from = ctx.from;
    if (!from) {
      await ctx.answerCallbackQuery({ text: CALLBACK_REPLIES.auth });
      return;
    }

    const result = await completeTodo(from.id, parsed.source, parsed, notifyQueue);
    if (!result.ok) {
      await ctx.answerCallbackQuery({ text: CALLBACK_REPLIES[result.reason] });
      return;
    }

    await ctx.answerCallbackQuery({
      text: result.already ? CALLBACK_REPLIES.already : CALLBACK_REPLIES.done,
    });

    const markup = ctx.callbackQuery.message?.reply_markup;
    if (!markup) return;

    const next = markup.inline_keyboard
      .map((row) =>
        row.filter(
          (button) =>
            !("callback_data" in button) ||
            button.callback_data !== ctx.callbackQuery.data,
        ),
      )
      .filter((row) => row.length);
    try {
      await ctx.editMessageReplyMarkup({
        reply_markup: { inline_keyboard: next },
      });
    } catch (err) {
      console.error(
        "[bot] failed to update reminder keyboard:",
        err instanceof Error ? err.message : err,
      );
    }
  });

  const worker = new Worker<NotificationJobPayload>(
    QUEUE_NOTIFICATIONS,
    async (job) => {
      const text = buildMessage(job.data);
      const keyboard = buildKeyboard(job.data);

      for (const telegramId of job.data.targetTelegramIds) {
        try {
          await bot.api.sendMessage(telegramId, text, {
            reply_markup: keyboard,
          });
        } catch (err) {
          console.error(
            `[bot] failed to notify ${telegramId}:`,
            err instanceof Error ? err.message : err,
          );
        }
      }
    },
    { connection },
  );

  worker.on("failed", (job, err) => {
    console.error(`[bot] job ${job?.id} failed:`, err.message);
  });

  bot.start({
    onStart: (info) => console.log(`[bot] started as @${info.username}`),
  });

  console.log("[bot] BullMQ worker listening on", QUEUE_NOTIFICATIONS);

  const stopScheduler = startScheduler(connection);

  const shutdown = async () => {
    await stopScheduler();
    await worker.close();
    await notifyQueue.close();
    await bot.stop();
    connection.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
