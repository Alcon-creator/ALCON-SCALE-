import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Permite al celular acceder al dev server por LAN. Next 16 bloquea por
   * defecto cualquier origen distinto de `localhost`, lo que hace fallar el
   * HMR WebSocket desde el móvil y deja la app sin hidratar (useState,
   * useEffect y onClick no disparan).
   *
   * Si cambiás de red y tu IP LAN cambia, agregala acá.
   */
  allowedDevOrigins: [
    "192.168.0.6",
    "192.168.0.*",
    "192.168.1.*",
    "10.0.0.*",
  ],
};

export default nextConfig;
