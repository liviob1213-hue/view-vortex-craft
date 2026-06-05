import React from "react";

const SCRIPT_ORDER = ["abertura", "desenvolvimento", "climax", "clímax", "fechamento"];

function capitalize(s: string) {
  const clean = s.replace(/_/g, " ").trim();
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function sortKeys(keys: string[]) {
  const lower = (k: string) => k.toLowerCase();
  const inOrder = keys.filter((k) => SCRIPT_ORDER.includes(lower(k)));
  if (inOrder.length === 0) return keys;
  const others = keys.filter((k) => !SCRIPT_ORDER.includes(lower(k)));
  inOrder.sort((a, b) => SCRIPT_ORDER.indexOf(lower(a)) - SCRIPT_ORDER.indexOf(lower(b)));
  return [...inOrder, ...others];
}

export function SafeContent({ value }: { value: unknown }): React.ReactElement | null {
  if (value === null || value === undefined || value === "") {
    return <span className="text-muted-foreground">—</span>;
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return <span className="whitespace-pre-wrap leading-relaxed">{String(value)}</span>;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground">—</span>;
    // If all primitives, render as chips/list
    const allPrimitive = value.every(
      (v) => typeof v === "string" || typeof v === "number" || typeof v === "boolean"
    );
    if (allPrimitive) {
      return (
        <ul className="list-disc list-inside space-y-1">
          {value.map((v, i) => (
            <li key={i}>{String(v)}</li>
          ))}
        </ul>
      );
    }
    return (
      <ul className="space-y-2">
        {value.map((v, i) => (
          <li key={i} className="pl-3 border-l-2 border-border">
            <SafeContent value={v} />
          </li>
        ))}
      </ul>
    );
  }

  if (typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = sortKeys(Object.keys(obj));
    if (keys.length === 0) return <span className="text-muted-foreground">—</span>;
    return (
      <div className="space-y-3">
        {keys.map((k) => (
          <div key={k} className="space-y-1">
            <div className="text-xs uppercase tracking-wider font-semibold text-primary">
              {capitalize(k)}
            </div>
            <div className="text-sm">
              <SafeContent value={obj[k]} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return null;
}

export function safeToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(safeToString).join("\n");
  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${capitalize(k)}:\n${safeToString(v)}`)
      .join("\n\n");
  }
  return String(value);
}
