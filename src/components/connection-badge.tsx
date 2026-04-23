"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function ConnectionBadge() {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (online) return null;

  return (
    <span className="flex items-center gap-1 rounded-full border border-[var(--status-cancelado)]/40 bg-[var(--status-cancelado)]/10 px-2 py-1 text-xs font-medium text-[var(--status-cancelado)]">
      <WifiOff className="h-3 w-3" />
      Sin conexión
    </span>
  );
}
