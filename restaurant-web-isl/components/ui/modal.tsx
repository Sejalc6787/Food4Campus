"use client";

import { useRef, useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}

const sizeClasses: Record<string, string> = {
  sm: "max-w-sm",
  md: "max-w-lg",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

export function Modal({ isOpen, onClose, title, children, size = "md" }: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) document.addEventListener("keydown", handleEsc);
    return () => document.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm">
      <div
        ref={overlayRef}
        className="flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
        onClick={(e) => e.target === overlayRef.current && onClose()}
      >
        <div className={`my-4 flex max-h-[calc(100vh-2rem)] w-full flex-col overflow-hidden rounded-xl bg-surface-light shadow-xl animate-in fade-in zoom-in-95 duration-200 sm:my-0 sm:max-h-[calc(100vh-3rem)] ${sizeClasses[size]}`}>
          {title && (
            <div className="flex shrink-0 items-center justify-between border-b border-border-light px-6 py-4">
              <h2 className="text-lg font-bold">{title}</h2>
              <button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-light text-text-secondary">
                <X size={20} />
              </button>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  confirmText?: string;
  variant?: "danger" | "primary";
  isLoading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = "Confirm",
  variant = "primary",
  isLoading,
}: ConfirmDialogProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="text-center">
        <h3 className="text-lg font-bold">{title}</h3>
        {description && <p className="text-sm text-text-secondary mt-2">{description}</p>}
        <div className="flex gap-3 mt-6 justify-center">
          <button onClick={onClose} className="px-4 py-2 text-sm font-semibold rounded-lg border border-border-light hover:bg-surface-light">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-semibold rounded-lg text-white ${
              variant === "danger" ? "bg-danger hover:bg-danger/90" : "bg-primary hover:bg-primary-dark"
            } disabled:opacity-50`}
          >
            {isLoading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
