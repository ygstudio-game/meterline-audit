"use client";

import { useEffect, useRef } from "react";

export function EmbedScriptSlot() {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = "";

    const script = document.createElement("script");
    script.src = `${window.location.origin}/embed.js`;
    host.appendChild(script);

    return () => {
      host.innerHTML = "";
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-label="Live embedded Meterline calculator"
      className="my-6 min-h-[360px]"
    />
  );
}

