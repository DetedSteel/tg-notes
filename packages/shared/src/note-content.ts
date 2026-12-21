export const NOTE_CONTENT_MAX_CHARS = 500_000;

export type NoteMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type NoteContentNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: NoteContentNode[];
  text?: string;
  marks?: NoteMark[];
};

export type NoteDoc = {
  type: "doc";
  content?: NoteContentNode[];
};

export type ExtractedTask = {
  id: string;
  text: string;
  checked: boolean;
};

export const EMPTY_NOTE_DOC: NoteDoc = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

export function isNoteDoc(value: unknown): value is NoteDoc {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { type?: unknown }).type === "doc"
  );
}

export function parseNoteContent(raw: unknown): NoteDoc {
  if (isNoteDoc(raw)) {
    return raw;
  }

  if (typeof raw !== "string") {
    return EMPTY_NOTE_DOC;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return EMPTY_NOTE_DOC;
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    if (isNoteDoc(parsed)) {
      return parsed;
    }
  } catch {
    // Legacy plain-text notes.
  }

  return {
    type: "doc",
    content: trimmed.split("\n").map((line) =>
      line
        ? { type: "paragraph", content: [{ type: "text", text: line }] }
        : { type: "paragraph" },
    ),
  };
}

export function serializeNoteContent(doc: NoteDoc): string {
  return JSON.stringify(doc);
}

export function extractPlainText(node: NoteDoc | NoteContentNode): string {
  const parts: string[] = [];

  function walk(current: NoteDoc | NoteContentNode) {
    if ("text" in current && current.text) {
      parts.push(current.text);
    }
    const children = current.content;
    if (!children?.length) return;
    for (const child of children) {
      walk(child);
    }
    if (
      current.type === "paragraph" ||
      current.type === "heading" ||
      current.type === "taskItem" ||
      current.type === "listItem" ||
      current.type === "blockquote" ||
      current.type === "codeBlock"
    ) {
      parts.push("\n");
    }
  }

  walk(node);
  return parts.join("").replace(/\n+/g, "\n").trim();
}

export function extractTasks(doc: NoteDoc): ExtractedTask[] {
  const tasks: ExtractedTask[] = [];

  function walk(node: NoteContentNode) {
    if (node.type === "taskItem") {
      const id = typeof node.attrs?.id === "string" ? node.attrs.id : "";
      if (id) {
        tasks.push({
          id,
          text: extractPlainText(node).replace(/\n+/g, " ").trim(),
          checked: Boolean(node.attrs?.checked),
        });
      }
    }
    node.content?.forEach(walk);
  }

  doc.content?.forEach(walk);
  return tasks;
}

export function withTasksChecked(
  doc: NoteDoc,
  ids: Iterable<string>,
  checked = true,
): NoteDoc {
  const wanted = new Set(ids);
  const clone = structuredClone(doc) as NoteDoc;

  function walk(node: NoteContentNode) {
    if (node.type === "taskItem" && typeof node.attrs?.id === "string") {
      if (wanted.has(node.attrs.id)) {
        node.attrs = { ...node.attrs, checked };
      }
    }
    node.content?.forEach(walk);
  }

  clone.content?.forEach(walk);
  return clone;
}

export function withTaskIds(
  doc: NoteDoc,
  createId: () => string = () => crypto.randomUUID(),
): NoteDoc {
  const clone = structuredClone(doc) as NoteDoc;

  function walk(node: NoteContentNode) {
    if (node.type === "taskItem") {
      node.attrs = { ...node.attrs };
      if (typeof node.attrs.id !== "string" || !node.attrs.id) {
        node.attrs.id = createId();
      }
    }
    node.content?.forEach(walk);
  }

  clone.content?.forEach(walk);
  return clone;
}

export function notePreview(doc: NoteDoc, max = 120): string {
  const text = extractPlainText(doc);
  if (text.length <= max) return text;
  return `${text.slice(0, max).trimEnd()}…`;
}
