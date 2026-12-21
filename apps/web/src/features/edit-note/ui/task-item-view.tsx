"use client";

import { NodeViewContent, NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { RemindTaskButton } from "./remind-task-button";

export function TaskItemView({ node, updateAttributes, editor }: NodeViewProps) {
  const checked = Boolean(node.attrs.checked);
  const taskId = typeof node.attrs.id === "string" ? node.attrs.id : null;
  const writable = editor.isEditable;

  return (
    <NodeViewWrapper className="flex flex-wrap items-start gap-2 py-1">
      <label className="flex min-h-11 min-w-11 items-center justify-center">
        <input
          type="checkbox"
          checked={checked}
          disabled={!writable}
          className="size-5 accent-[var(--accent)]"
          contentEditable={false}
          onMouseDown={(event) => event.preventDefault()}
          onChange={(event) => {
            if (!writable) return;
            updateAttributes({ checked: event.target.checked });
          }}
        />
      </label>
      <NodeViewContent
        as="div"
        className={[
          "note-task-content min-w-0 flex-1 basis-40 pt-2",
          checked ? "text-muted line-through" : "",
        ].join(" ")}
      />
      <div
        className="flex min-h-11 items-center"
        contentEditable={false}
        onMouseDown={(event) => event.preventDefault()}
      >
        <RemindTaskButton editor={editor} taskId={taskId} />
      </div>
    </NodeViewWrapper>
  );
}
