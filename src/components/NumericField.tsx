"use client";

import { useEffect, useState } from "react";

interface NumericFieldProps {
  id: string;
  value: number;
  min?: number;
  max?: number;
  onCommit: (next: number) => void;
  className?: string;
}

export function NumericField({
  id,
  value,
  min = 1,
  max,
  onCommit,
  className = "",
}: NumericFieldProps) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  function clamp(n: number): number {
    let clamped = Math.max(min, Math.round(n));
    if (typeof max === "number") clamped = Math.min(max, clamped);
    return clamped;
  }

  return (
    <input
      id={id}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      value={focused ? draft : String(value)}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(/[^0-9]/g, "");
        setDraft(raw);
        if (raw.length > 0) {
          const parsed = Number(raw);
          if (Number.isFinite(parsed) && parsed >= min) {
            onCommit(clamp(parsed));
          }
        }
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(draft);
        const next = Number.isFinite(parsed) && draft.length > 0 ? clamp(parsed) : min;
        setDraft(String(next));
        if (next !== value) {
          onCommit(next);
        }
      }}
      className={className}
    />
  );
}

