import { WifiOff } from "lucide-react";
import { RetryButton } from "./retry-button";

export const metadata = {
  title: "Sin conexión — ALCON Scale",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center p-6">
      <div className="flex max-w-sm flex-col items-center gap-4 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
          <WifiOff className="h-8 w-8 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-xl font-semibold">Sin conexión</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            No se pudo cargar esta pantalla. Los pedidos y agenda que ya
            visitaste siguen disponibles desde la app instalada.
          </p>
        </div>
        <RetryButton />
      </div>
    </main>
  );
}
