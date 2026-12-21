"use client";

import type { ReactNode } from "react";
import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { type Editor, useEditorState } from "@tiptap/react";

function ToolbarButton({
  label,
  active,
  disabled,
  onPress,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      isIconOnly
      size="sm"
      variant={active ? "primary" : "ghost"}
      aria-label={label}
      aria-pressed={active}
      isDisabled={disabled}
      className="min-h-11 min-w-11"
      onPress={onPress}
    >
      {children}
    </Button>
  );
}

export function EditorToolbar({ editor }: { editor: Editor }) {
  const t = useTranslations("notes.editor.toolbar");
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      bold: current.isActive("bold"),
      italic: current.isActive("italic"),
      underline: current.isActive("underline"),
      strike: current.isActive("strike"),
      code: current.isActive("code"),
      codeBlock: current.isActive("codeBlock"),
      bulletList: current.isActive("bulletList"),
      orderedList: current.isActive("orderedList"),
      taskList: current.isActive("taskList"),
      blockquote: current.isActive("blockquote"),
      heading2: current.isActive("heading", { level: 2 }),
      heading3: current.isActive("heading", { level: 3 }),
    }),
  });

  if (!state) return null;

  return (
    <div
      role="toolbar"
      aria-label={t("aria")}
      className="flex flex-wrap gap-1 border-b border-separator p-1.5"
    >
      <ToolbarButton
        label={t("bold")}
        active={state.bold}
        onPress={() => editor.chain().focus().toggleBold().run()}
      >
        <span className="font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton
        label={t("italic")}
        active={state.italic}
        onPress={() => editor.chain().focus().toggleItalic().run()}
      >
        <span className="italic">I</span>
      </ToolbarButton>
      <ToolbarButton
        label={t("underline")}
        active={state.underline}
        onPress={() => editor.chain().focus().toggleUnderline().run()}
      >
        <span className="underline">U</span>
      </ToolbarButton>
      <ToolbarButton
        label={t("strike")}
        active={state.strike}
        onPress={() => editor.chain().focus().toggleStrike().run()}
      >
        <span className="line-through">S</span>
      </ToolbarButton>
      <ToolbarButton
        label={t("code")}
        active={state.code}
        onPress={() => editor.chain().focus().toggleCode().run()}
      >
        {"<>"}
      </ToolbarButton>
      <ToolbarButton
        label={t("codeBlock")}
        active={state.codeBlock}
        onPress={() => editor.chain().focus().toggleCodeBlock().run()}
      >
        {"{ }"}
      </ToolbarButton>
      <ToolbarButton
        label={t("heading2")}
        active={state.heading2}
        onPress={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        H2
      </ToolbarButton>
      <ToolbarButton
        label={t("heading3")}
        active={state.heading3}
        onPress={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        H3
      </ToolbarButton>
      <ToolbarButton
        label={t("bulletList")}
        active={state.bulletList}
        onPress={() => editor.chain().focus().toggleBulletList().run()}
      >
        •
      </ToolbarButton>
      <ToolbarButton
        label={t("orderedList")}
        active={state.orderedList}
        onPress={() => editor.chain().focus().toggleOrderedList().run()}
      >
        1.
      </ToolbarButton>
      <ToolbarButton
        label={t("taskList")}
        active={state.taskList}
        onPress={() => editor.chain().focus().toggleTaskList().run()}
      >
        ☑
      </ToolbarButton>
      <ToolbarButton
        label={t("blockquote")}
        active={state.blockquote}
        onPress={() => editor.chain().focus().toggleBlockquote().run()}
      >
        “
      </ToolbarButton>
    </div>
  );
}
