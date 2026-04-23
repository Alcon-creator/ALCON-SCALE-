"use client";

import { useCallback, useRef } from "react";

interface UseLongPressOptions {
  onLongPress: () => void;
  onTap?: () => void;
  ms?: number;
  moveThreshold?: number;
}

/**
 * Hook de long-press compatible con mouse + touch usando Pointer Events.
 * - Cancela si el dedo se mueve (scroll) más allá del threshold.
 * - Distingue tap de long-press: si se suelta antes del timeout → onTap.
 */
export function useLongPress({
  onLongPress,
  onTap,
  ms = 450,
  moveThreshold = 10,
}: UseLongPressOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggeredRef = useRef(false);
  const startXYRef = useRef({ x: 0, y: 0 });

  const clear = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      triggeredRef.current = false;
      startXYRef.current = { x: e.clientX, y: e.clientY };
      timerRef.current = setTimeout(() => {
        triggeredRef.current = true;
        timerRef.current = null;
        onLongPress();
      }, ms);
    },
    [ms, onLongPress]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!timerRef.current) return;
      const dx = Math.abs(e.clientX - startXYRef.current.x);
      const dy = Math.abs(e.clientY - startXYRef.current.y);
      if (dx > moveThreshold || dy > moveThreshold) clear();
    },
    [clear, moveThreshold]
  );

  const onPointerUp = useCallback(() => {
    if (timerRef.current) {
      clear();
      if (!triggeredRef.current) onTap?.();
    }
  }, [clear, onTap]);

  const onPointerCancel = useCallback(() => {
    clear();
  }, [clear]);

  // Evita el menú contextual nativo cuando viene de un long-press
  // (especialmente iOS Safari).
  const onContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
  }, []);

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onContextMenu,
  };
}
