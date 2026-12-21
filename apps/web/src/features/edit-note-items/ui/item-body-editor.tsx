"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { EMPTY_NOTE_DOC, type NoteDoc } from "@tg-notes/shared";
import "@/features/edit-note/ui/note-editor.css";

/**
 * The rich-text body that lives inside an expanded item. Saves on blur rather
 * than on every keystroke — one row is a small document and the user always ends
 * an edit by leaving the field.
 */
export function ItemBodyEditor({
  value,
  writable,
  onSave,
}: {
  value: NoteDoc | null;
  writable: boolean;
  onSave: (doc: NoteDoc) => void;
}) {
  const t = useTranslations("notes.items");
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;

  const editor = useEditor({
    immediatelyRender: false,
    editable: writable,
    extensions: [
      StarterKit.configure({ heading: false }),
      Placeholder.configure({ placeholder: t("bodyPlaceholder") }),
    ],
    content: value ?? EMPTY_NOTE_DOC,
    onBlur: ({ editor: current }) => {
      if (!writable) return;
      onSaveRef.current(current.getJSON() as NoteDoc);
    },
  });

  useEffect(() => {
    editor?.setEditable(writable);
  }, [editor, writable]);

  if (!editor) {
    return <div className="px-1 py-2 text-sm text-muted">…</div>;
  }

  return (
    <div className="note-editor note-item-body rounded-xl border border-separator bg-background">
      <EditorContent editor={editor} />
    </div>
  );
}
