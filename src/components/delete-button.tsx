"use client";

import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import type { ActionState } from "@/actions/auth";

interface DeleteButtonProps {
  label?: string;
  confirmMessage: string;
  onDelete: () => Promise<ActionState>;
}

export function DeleteButton({
  label = "Delete",
  confirmMessage,
  onDelete,
}: DeleteButtonProps) {
  const [isPending, startTransition] = useTransition();

  const handleClick = () => {
    if (!window.confirm(confirmMessage)) return;
    startTransition(async () => {
      const result = await onDelete();
      if (result.error) {
        window.alert(result.error);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {isPending ? "..." : label}
    </button>
  );
}
