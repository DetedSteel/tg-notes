"use client";

import { Plugin, PluginKey } from "@tiptap/pm/state";
import { ReactNodeViewRenderer } from "@tiptap/react";
import TaskItem from "@tiptap/extension-task-item";
import { TaskItemView } from "../ui/task-item-view";

const taskItemIdsKey = new PluginKey("noteTaskItemIds");

export const NoteTaskItem = TaskItem.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-task-id"),
        renderHTML: (attributes) =>
          attributes.id ? { "data-task-id": attributes.id } : {},
      },
    };
  },

  addNodeView() {
    return ReactNodeViewRenderer(TaskItemView, {
      as: "li",
      className: "note-task-item",
      attrs: ({ node }) => ({
        "data-type": "taskItem",
        "data-checked": node.attrs.checked ? "true" : "false",
        ...(typeof node.attrs.id === "string" && node.attrs.id
          ? { "data-task-id": node.attrs.id }
          : {}),
      }),
    });
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: taskItemIdsKey,
        appendTransaction: (_transactions, _oldState, newState) => {
          const { tr } = newState;
          let modified = false;
          newState.doc.descendants((node, pos) => {
            if (node.type.name === "taskItem" && !node.attrs.id) {
              tr.setNodeMarkup(pos, undefined, {
                ...node.attrs,
                id: crypto.randomUUID(),
              });
              modified = true;
            }
          });
          return modified ? tr : null;
        },
      }),
    ];
  },
}).configure({ nested: true });
