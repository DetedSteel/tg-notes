/** Telegram callback_data is 64 bytes; a UUID is 36, so we pack them. */

function compactUuid(id: string): string {
  return Buffer.from(id.replaceAll("-", ""), "hex").toString("base64url");
}

function expandUuid(compact: string): string | null {
  if (compact.length !== 22) return null;
  const hex = Buffer.from(compact, "base64url").toString("hex");
  if (!/^[0-9a-f]{32}$/i.test(hex)) return null;
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function doneItemCallback(itemId: string) {
  return `di:${compactUuid(itemId)}`;
}

export function doneTaskCallback(noteId: string, taskId: string) {
  return `dt:${compactUuid(noteId)}${compactUuid(taskId)}`;
}

export type DoneCallback =
  | { source: "item"; itemId: string }
  | { source: "task"; noteId: string; taskId: string };

export function parseDoneCallback(data: string): DoneCallback | null {
  if (data.startsWith("di:")) {
    const itemId = expandUuid(data.slice(3));
    return itemId ? { source: "item", itemId } : null;
  }
  if (data.startsWith("dt:") && data.length === 47) {
    const noteId = expandUuid(data.slice(3, 25));
    const taskId = expandUuid(data.slice(25));
    return noteId && taskId ? { source: "task", noteId, taskId } : null;
  }
  return null;
}
