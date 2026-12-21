import "server-only";

import { Queue } from "bullmq";
import { Redis } from "ioredis";
import {
  QUEUE_NOTIFICATIONS,
  type NotificationJobPayload,
} from "@tg-notes/shared";

let connection: Redis | null = null;
let queue: Queue<NotificationJobPayload> | null = null;

function getConnection() {
  if (!connection) {
    connection = new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
      maxRetriesPerRequest: null,
    });
  }
  return connection;
}

export function getNotificationQueue() {
  if (!queue) {
    queue = new Queue<NotificationJobPayload>(QUEUE_NOTIFICATIONS, {
      connection: getConnection(),
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    });
  }
  return queue;
}

export async function enqueueNotification(payload: NotificationJobPayload) {
  if (!payload.targetTelegramIds.length) return;
  try {
    await getNotificationQueue().add(payload.type, payload);
  } catch (err) {
    console.error("[queue] enqueue failed:", err);
  }
}
