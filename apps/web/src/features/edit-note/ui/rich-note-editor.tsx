"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import TaskList from "@tiptap/extension-task-list";
import {
  extractTasks,
  type NoteDoc,
  type NoteMemberDto,
  type TaskReminderDto,
} from "@tg-notes/shared";
import { NoteTaskItem } from "../lib/note-task-item";
import { NoteEditorMetaProvider } from "../model/note-editor-meta";
import { EditorToolbar } from "./editor-toolbar";
import "./note-editor.css";

export function RichNoteEditor({
  noteId,
  currentUserId,
  members,
  reminders,
  writable,
  initialContent,
  onChange,
  onTasksCheckedChange,
}: {
  noteId: string;
  currentUserId: string;
  members: NoteMemberDto[];
  reminders: TaskReminderDto[];
  writable: boolean;
  initialContent: NoteDoc;
  onChange: (content: NoteDoc) => void;
  onTasksCheckedChange?: (content: NoteDoc) => void;
}) {
  const t = useTranslations("notes.editor");
  const previousTasks = useRef(extractTasks(initialContent));
  const onChangeRef = useRef(onChange);
  const onTasksCheckedChangeRef = useRef(onTasksCheckedChange);
  onChangeRef.current = onChange;
  onTasksCheckedChangeRef.current = onTasksCheckedChange;

  const editor = useEditor({
    immediatelyRender: false,
    editable: writable,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      TaskList,
      NoteTaskItem,
      Placeholder.configure({
        placeholder: t("contentPlaceholder"),
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: "tiptap",
        "aria-label": t("contentPlaceholder"),
      },
    },
    onUpdate: ({ editor: current }) => {
      const doc = current.getJSON() as NoteDoc;
      onChangeRef.current(doc);
      const nextTasks = extractTasks(doc);
      const changed = nextTasks.some((task) => {
        const previous = previousTasks.current.find((item) => item.id === task.id);
        return previous && previous.checked !== task.checked;
      });
      previousTasks.current = nextTasks;
      if (changed) {
        onTasksCheckedChangeRef.current?.(doc);
      }
    },
  });

  useEffect(() => {
    editor?.setEditable(writable);
  }, [editor, writable]);

  return (
    <NoteEditorMetaProvider
      value={{ noteId, currentUserId, writable, members, reminders }}
    >
      <div className="note-editor overflow-hidden rounded-2xl border border-separator bg-surface">
        {writable && editor && <EditorToolbar editor={editor} />}
        {editor ? (
          <EditorContent editor={editor} />
        ) : (
          <div className="min-h-80 px-4 py-3 text-muted">{t("loadingEditor")}</div>
        )}
      </div>
    </NoteEditorMetaProvider>
  );
}
