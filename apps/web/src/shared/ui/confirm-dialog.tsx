"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertDialog, Button } from "@heroui/react";
import { useTranslations } from "next-intl";

export type ConfirmDialogVariant = "danger" | "primary";

export type ConfirmDialogOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmDialogVariant;
};

export type ConfirmDialogProps = ConfirmDialogOptions & {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending?: boolean;
};

type ConfirmRequest = ConfirmDialogOptions & {
  resolve: (value: boolean) => void;
};

const ConfirmDialogContext = createContext<
  ((options: ConfirmDialogOptions) => Promise<boolean>) | null
>(null);

export function ConfirmDialog({
  isOpen,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "danger",
  isPending = false,
  onConfirm,
}: ConfirmDialogProps) {
  const t = useTranslations("common.confirm");
  const confirmText =
    confirmLabel ?? (variant === "danger" ? t("delete") : t("ok"));
  const cancelText = cancelLabel ?? t("cancel");

  return (
    <AlertDialog isOpen={isOpen} onOpenChange={onOpenChange}>
      <AlertDialog.Backdrop
        variant="opaque"
        isKeyboardDismissDisabled={false}
      >
        <AlertDialog.Container placement="center" size="sm">
          <AlertDialog.Dialog className="max-w-[calc(100vw-2rem)] rounded-2xl sm:max-w-[400px]">
            <AlertDialog.Header>
              <AlertDialog.Icon
                status={variant === "danger" ? "danger" : "accent"}
              />
              <AlertDialog.Heading>{title}</AlertDialog.Heading>
            </AlertDialog.Header>
            {description ? (
              <AlertDialog.Body>
                <p className="m-0 text-sm leading-relaxed text-muted">
                  {description}
                </p>
              </AlertDialog.Body>
            ) : null}
            <AlertDialog.Footer className="flex-col-reverse sm:flex-row">
              <Button
                variant="outline"
                className="min-h-11 w-full sm:w-auto"
                isDisabled={isPending}
                onPress={() => onOpenChange(false)}
              >
                {cancelText}
              </Button>
              <Button
                variant={variant}
                className="min-h-11 w-full sm:w-auto"
                isPending={isPending}
                onPress={onConfirm}
              >
                {confirmText}
              </Button>
            </AlertDialog.Footer>
          </AlertDialog.Dialog>
        </AlertDialog.Container>
      </AlertDialog.Backdrop>
    </AlertDialog>
  );
}

export function ConfirmDialogProvider({ children }: { children: ReactNode }) {
  const pendingRef = useRef<ConfirmRequest | null>(null);
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ConfirmDialogOptions | null>(null);

  const confirm = useCallback((next: ConfirmDialogOptions) => {
    return new Promise<boolean>((resolve) => {
      pendingRef.current?.resolve(false);
      pendingRef.current = { ...next, resolve };
      setOptions(next);
      setOpen(true);
    });
  }, []);

  const settle = useCallback((value: boolean) => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    setOpen(false);
    pending?.resolve(value);
  }, []);

  return (
    <ConfirmDialogContext.Provider value={confirm}>
      {children}
      <ConfirmDialog
        isOpen={open}
        title={options?.title ?? ""}
        description={options?.description}
        confirmLabel={options?.confirmLabel}
        cancelLabel={options?.cancelLabel}
        variant={options?.variant}
        onOpenChange={(next) => {
          if (!next) settle(false);
        }}
        onConfirm={() => settle(true)}
      />
    </ConfirmDialogContext.Provider>
  );
}

export function useConfirmDialog() {
  const confirm = useContext(ConfirmDialogContext);
  if (!confirm) {
    throw new Error("useConfirmDialog must be used within ConfirmDialogProvider");
  }
  return confirm;
}
