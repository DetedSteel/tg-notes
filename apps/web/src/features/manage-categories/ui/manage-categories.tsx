"use client";

import { useMemo, useState } from "react";
import { Button, Input, Modal } from "@heroui/react";
import { useTranslations } from "next-intl";
import {
  CATEGORY_COLORS,
  CATEGORY_KINDS,
  categoryColor,
  type CategoryKind,
  type NoteCategoryDto,
} from "@tg-notes/shared";
import {
  CategoryMark,
  useCategoryLabel,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from "@/entities/note-category";
import { SegmentedControl, PlusIcon, TrashIcon, useConfirmDialog } from "@/shared/ui";
import { CategoryAppearance } from "./category-appearance";

export function ManageCategories({
  noteId,
  categories,
}: {
  noteId: string;
  categories: NoteCategoryDto[];
}) {
  const tClose = useTranslations("common");
  const t = useTranslations("notes.finance");
  const confirm = useConfirmDialog();
  const categoryLabel = useCategoryLabel();
  const createCategory = useCreateCategory(noteId);
  const updateCategory = useUpdateCategory(noteId);
  const deleteCategory = useDeleteCategory(noteId);

  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CategoryKind>("expense");
  const [name, setName] = useState("");
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [icon, setIcon] = useState<string>("spark");
  const [editingId, setEditingId] = useState<string | null>(null);

  const visible = useMemo(
    () => categories.filter((category) => category.kind === kind),
    [categories, kind],
  );

  const editing = visible.find((category) => category.id === editingId) ?? null;

  const resetForm = () => {
    setName("");
    setColor(CATEGORY_COLORS[0]);
    setIcon("spark");
    setEditingId(null);
  };

  const submit = () => {
    const next = name.trim();
    if (!next) return;
    if (editing) {
      const storedName =
        editing.name.startsWith("@") && next === categoryLabel(editing.name)
          ? editing.name
          : next;
      updateCategory.mutate({
        categoryId: editing.id,
        payload: { name: storedName, color, icon, kind },
      });
    } else {
      createCategory.mutate({ name: next, kind, color, icon });
    }
    resetForm();
  };

  return (
    <>
      <Button
        size="sm"
        variant="outline"
        className="min-h-11"
        onPress={() => setOpen(true)}
      >
        {t("manageCategories")}
      </Button>

      <Modal
        isOpen={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) resetForm();
        }}
      >
        <Modal.Backdrop>
          <Modal.Container placement="center" size="md" scroll="inside">
            <Modal.Dialog>
              <Modal.CloseTrigger aria-label={tClose("close")} />
              <Modal.Header>
                <Modal.Heading>{t("manageCategories")}</Modal.Heading>
              </Modal.Header>
              <Modal.Body className="flex flex-col gap-3">
                <SegmentedControl value={kind} aria-label={t("kind")}
                  options={CATEGORY_KINDS.map(id => ({ id, label: t(id) }))}
                  onChange={value => { setKind(value); resetForm(); }} />

                <ul className="m-0 flex list-none flex-col gap-1 p-0">
                  {visible.map((category, index) => (
                    <li
                      key={category.id}
                      className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2"
                    >
                      <CategoryMark
                        category={{
                          color: categoryColor(category, index),
                          icon: category.icon,
                        }}
                        className="size-9"
                      />
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left text-sm"
                        onClick={() => {
                          setEditingId(category.id);
                          setName(
                            category.name.startsWith("@")
                              ? categoryLabel(category.name)
                              : category.name,
                          );
                          setColor(categoryColor(category, index));
                          setIcon(category.icon ?? "spark");
                        }}
                      >
                        {categoryLabel(category.name)}
                      </button>
                      <Button
                        isIconOnly
                        size="sm"
                        variant="ghost"
                        className="min-h-11 min-w-11 text-danger"
                        aria-label={t("deleteCategory")}
                        onPress={async () => {
                          const ok = await confirm({
                            title: t("deleteCategoryTitle"),
                            description: t("deleteCategoryConfirm"),
                          });
                          if (!ok) return;
                          if (editingId === category.id) resetForm();
                          deleteCategory.mutate(category.id);
                        }}
                      >
                        <TrashIcon />
                      </Button>
                    </li>
                  ))}
                </ul>

                <Input
                  fullWidth
                  aria-label={t("newCategory")}
                  placeholder={t("newCategory")}
                  className="min-h-11"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submit();
                    }
                  }}
                />

                <CategoryAppearance
                  color={color}
                  icon={icon}
                  colorLabel={t("color")}
                  iconLabel={t("icon")}
                  onColorChange={setColor}
                  onIconChange={setIcon}
                />

                <Button
                  className="min-h-11"
                  aria-label={editing ? t("save") : t("addCategory")}
                  isDisabled={!name.trim()}
                  isPending={
                    createCategory.isPending || updateCategory.isPending
                  }
                  onPress={submit}
                >
                  <PlusIcon />
                  {editing ? t("save") : t("addCategory")}
                </Button>
              </Modal.Body>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
