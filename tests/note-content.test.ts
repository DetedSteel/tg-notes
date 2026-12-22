import { describe, expect, test } from "@jest/globals";
import {
  extractTasks,
  parseNoteContent,
  serializeNoteContent,
  withTaskIds,
  withTasksChecked,
  type NoteContentNode,
  type NoteDoc,
} from "../packages/shared/src/note-content";

function paragraph(text: string): NoteContentNode {
  return { type: "paragraph", content: [{ type: "text", text }] };
}

function taskItem(
  text: string,
  attrs: Record<string, unknown>,
): NoteContentNode {
  return { type: "taskItem", attrs, content: [paragraph(text)] };
}

describe("note content", () => {
  test.each(["", "   "])("parses empty note %j as one empty paragraph", (raw) => {
    expect(parseNoteContent(raw)).toStrictEqual({
      type: "doc",
      content: [{ type: "paragraph" }],
    });
  });

  test("preserves empty paragraphs in legacy plain-text notes", () => {
    expect(parseNoteContent("Первая\n\nПоследняя")).toStrictEqual({
      type: "doc",
      content: [paragraph("Первая"), { type: "paragraph" }, paragraph("Последняя")],
    });
  });

  test("preserves formatted TipTap content through serialization and parsing", () => {
    const doc: NoteDoc = {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Bold", marks: [{ type: "bold" }] },
            { type: "text", text: " and plain text" },
          ],
        },
        {
          type: "taskList",
          content: [
            taskItem("Finished", { id: "finished", checked: true }),
            taskItem("Pending", { id: "pending", checked: false }),
          ],
        },
      ],
    };
    const expected = structuredClone(doc);

    expect(parseNoteContent(serializeNoteContent(doc))).toStrictEqual(expected);
  });

  test("assigns missing task IDs while preserving existing IDs and the original document", () => {
    const doc: NoteDoc = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            taskItem("Existing", { id: "existing", checked: true }),
            taskItem("New", { checked: false }),
          ],
        },
      ],
    };
    const original = structuredClone(doc);

    expect(withTaskIds(doc, () => "generated")).toStrictEqual({
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            taskItem("Existing", { id: "existing", checked: true }),
            taskItem("New", { id: "generated", checked: false }),
          ],
        },
      ],
    });
    expect(doc).toStrictEqual(original);
  });

  test("extracts only tasks with nonempty string IDs in document order", () => {
    const doc: NoteDoc = {
      type: "doc",
      content: [
        {
          type: "taskList",
          content: [
            taskItem("First task", { id: "z", checked: false }),
            taskItem("Missing ID", { checked: true }),
            taskItem("Empty ID", { id: "", checked: false }),
            taskItem("Numeric ID", { id: 123, checked: false }),
            taskItem("Last task", { id: "a", checked: true }),
          ],
        },
      ],
    };

    expect(extractTasks(doc)).toStrictEqual([
      { id: "z", text: "First task", checked: false },
      { id: "a", text: "Last task", checked: true },
    ]);
  });

  test("checks and unchecks only the selected task without mutating either input", () => {
    function documentWithTarget(checked: boolean): NoteDoc {
      return {
        type: "doc",
        content: [
          paragraph("Unrelated content"),
          {
            type: "taskList",
            content: [
              taskItem("Already checked", { id: "checked", checked: true }),
              taskItem("Selected", { id: "target", checked }),
              taskItem("Still unchecked", { id: "unchecked", checked: false }),
            ],
          },
        ],
      };
    }

    const doc = documentWithTarget(false);
    const original = structuredClone(doc);
    const checked = withTasksChecked(doc, ["target"], true);

    expect(checked).toStrictEqual(documentWithTarget(true));
    expect(doc).toStrictEqual(original);

    const checkedInput = structuredClone(checked);
    const unchecked = withTasksChecked(checked, ["target"], false);

    expect(unchecked).toStrictEqual(documentWithTarget(false));
    expect(checked).toStrictEqual(checkedInput);
  });
});
