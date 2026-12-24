import type { Settings } from "./types";

const nf = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function money(n: number, currency: Settings["currency"], compact = false): string {
  const v = compact && Math.abs(n) >= 10_000 ? compactNum(n) : (Math.abs(n) >= 1000 ? nf0 : nf).format(n);
  return currency === "USD" ? `$${v}` : `${v} G`;
}

export function moneyParts(n: number, currency: Settings["currency"]) {
  const v = (Math.abs(n) >= 1000 ? nf0 : nf).format(Math.abs(n));
  return { sign: n < 0 ? "−" : "", value: v, unit: currency === "USD" ? "USD" : "HTG" };
}

function compactNum(n: number) {
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}

export function pct(n: number) {
  return `${Math.round(n * 100)}%`;
}

export function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
