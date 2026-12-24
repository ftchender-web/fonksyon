export const DAYS = ["Dimanch", "Lendi", "Madi", "Mèkredi", "Jedi", "Vandredi", "Samdi"];
export const DAYS_SHORT = ["Dim", "Len", "Mad", "Mèk", "Jed", "Van", "Sam"];
export const DAYS_LETTER = ["D", "L", "M", "M", "J", "V", "S"];
export const MONTHS = [
  "Janvye", "Fevriye", "Mas", "Avril", "Me", "Jen",
  "Jiyè", "Out", "Septanm", "Oktòb", "Novanm", "Desanm",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function dateKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function today(): string {
  return dateKey(new Date());
}

export function monthKey(key: string): string {
  return key.slice(0, 7);
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

export function longDate(key: string): string {
  const d = parseKey(key);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

export function shortDate(key: string): string {
  const d = parseKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3).toLowerCase()}.`;
}

export function relativeDay(key: string): string {
  const t = today();
  if (key === t) return "Jodi a";
  if (key === addDays(t, 1)) return "Demen";
  if (key === addDays(t, -1)) return "Yè";
  const diff = daysBetween(t, key);
  if (diff > 1 && diff < 7) return DAYS[parseKey(key).getDay()];
  return shortDate(key);
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86_400_000);
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Bonjou";
  if (h < 18) return "Bon aprèmidi";
  return "Bonswa";
}

export function dow(key: string): number {
  return parseKey(key).getDay();
}
