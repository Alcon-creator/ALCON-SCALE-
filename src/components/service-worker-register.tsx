"use client";

import { useEffect } from "react";

/**
 * Registra el service worker al montar. Re-ejecuta cada tab/recarga.
 *
 * - Sólo en producción (en dev interfiere con HMR).
 * - Si hay un SW nuevo esperando, le manda SKIP_WAITING para activar sin
 *   esperar al cierre de todas las pestañas.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") return;

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        // Si hay uno esperando en segundo plano, activalo ya
        if (reg.waiting) {
          reg.waiting.postMessage("SKIP_WAITING");
        }

        reg.addEventListener("updatefound", () => {
          const newSW = reg.installing;
          if (!newSW) return;
          newSW.addEventListener("statechange", () => {
            if (newSW.state === "installed" && navigator.serviceWorker.controller) {
              newSW.postMessage("SKIP_WAITING");
            }
          });
        });
      } catch {
        /* silencioso — si el SW falla, la app sigue funcionando online */
      }
    };

    // Esperá a que la pagina esté cargada para no pelear por CPU
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }, []);

  return null;
}
