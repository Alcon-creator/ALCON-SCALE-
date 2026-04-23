"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Página aislada SIN layout, SIN auth, SIN shell — minimal React.
 * Objetivo: determinar dónde se pierden los taps en móvil.
 *
 * Si el botón React onClick NO incrementa el contador pero los nativos SÍ,
 * el bug está en la app (overlay, CSS). Si ninguno funciona, es el device.
 */
export default function TestTapsPage() {
  const [reactClicks, setReactClicks] = useState(0);
  const [nativeClicks, setNativeClicks] = useState(0);
  const [pointerUps, setPointerUps] = useState(0);
  const [touches, setTouches] = useState(0);
  const nativeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const btn = nativeBtnRef.current;
    if (!btn) return;
    const handleClick = () => setNativeClicks((v) => v + 1);
    btn.addEventListener("click", handleClick);
    return () => btn.removeEventListener("click", handleClick);
  }, []);

  return (
    <main
      style={{
        padding: "24px",
        fontFamily: "system-ui, sans-serif",
        minHeight: "100dvh",
      }}
    >
      <h1 style={{ fontSize: 20, fontWeight: 700 }}>Test de taps móvil</h1>
      <p style={{ fontSize: 14, marginTop: 4 }}>
        Tocá cada botón 3 veces. Anotá qué contadores suben.
      </p>

      <div
        style={{
          marginTop: 16,
          padding: 12,
          background: "#f5f5f5",
          borderRadius: 8,
          fontSize: 14,
          fontFamily: "monospace",
        }}
      >
        <div>React onClick: <strong>{reactClicks}</strong></div>
        <div>Native addEventListener: <strong>{nativeClicks}</strong></div>
        <div>onPointerUp: <strong>{pointerUps}</strong></div>
        <div>onTouchEnd: <strong>{touches}</strong></div>
      </div>

      <button
        onClick={() => setReactClicks((v) => v + 1)}
        style={{
          display: "block",
          marginTop: 16,
          width: "100%",
          padding: 16,
          background: "#2563eb",
          color: "white",
          border: "none",
          borderRadius: 12,
          fontSize: 16,
          fontWeight: 600,
        }}
      >
        1) React onClick (+1 react)
      </button>

      <button
        ref={nativeBtnRef}
        style={{
          display: "block",
          marginTop: 12,
          width: "100%",
          padding: 16,
          background: "#16a34a",
          color: "white",
          border: "none",
          borderRadius: 12,
          fontSize: 16,
          fontWeight: 600,
        }}
      >
        2) Native addEventListener (+1 native)
      </button>

      <button
        onPointerUp={() => setPointerUps((v) => v + 1)}
        onTouchEnd={() => setTouches((v) => v + 1)}
        style={{
          display: "block",
          marginTop: 12,
          width: "100%",
          padding: 16,
          background: "#d97706",
          color: "white",
          border: "none",
          borderRadius: 12,
          fontSize: 16,
          fontWeight: 600,
        }}
      >
        3) onPointerUp + onTouchEnd
      </button>

      <div
        style={{
          marginTop: 24,
          padding: 12,
          background: "#fef3c7",
          borderRadius: 8,
          fontSize: 13,
          lineHeight: 1.4,
        }}
      >
        <strong>Diagnóstico esperado:</strong>
        <ul style={{ marginTop: 8, paddingLeft: 20 }}>
          <li>
            Los 4 contadores suben → el problema es un overlay en la app
          </li>
          <li>
            Solo nativos suben → hidratación React rota
          </li>
          <li>
            Ningún contador sube → device/browser issue (zoom, gesture lock)
          </li>
        </ul>
      </div>
    </main>
  );
}
