"use client";

import { useTransition } from "react";
import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  NEXT_STATUS,
  NEXT_STATUS_LABELS,
  type OrderStatus,
} from "@/lib/orders/status";
import { transitionStatusAction } from "../actions";

export function StatusActions({
  orderId,
  status,
}: {
  orderId: string;
  status: OrderStatus;
}) {
  const [pending, startTransition] = useTransition();
  const next = NEXT_STATUS[status];
  const label = next ? NEXT_STATUS_LABELS[status] : null;

  if (!next || !label) return null;

  return (
    <Button
      type="button"
      size="md"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await transitionStatusAction(orderId, next);
        })
      }
    >
      {pending ? "Actualizando…" : label}
      {!pending ? <ChevronRight className="h-4 w-4" /> : null}
    </Button>
  );
}
