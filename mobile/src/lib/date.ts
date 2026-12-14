const pad = (n: number) => String(n).padStart(2, "0");

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d || 1);
};
export const todayISO = () => toISO(new Date());
export const monthKey = (iso: string) => iso.slice(0, 7); // "2026-12"
export const currentMonthKey = () => monthKey(todayISO());

export function shiftMonth(key: string, delta: number) {
  const [y, m] = key.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

const dayFmt = new Intl.DateTimeFormat("en-IE", { weekday: "short", day: "numeric", month: "short" });
const monthShortFmt = new Intl.DateTimeFormat("en-IE", { month: "short" });
const monthLongFmt = new Intl.DateTimeFormat("en-IE", { month: "long" });

export function relativeDay(iso: string) {
  if (iso === todayISO()) return "Today";
  const y = new Date();
  y.setDate(y.getDate() - 1);
  if (iso === toISO(y)) return "Yesterday";
  return dayFmt.format(fromISO(iso));
}
export const monthShort = (key: string) => monthShortFmt.format(fromISO(`${key}-01`));
export const monthLong = (key: string) => monthLongFmt.format(fromISO(`${key}-01`));

export function daysLeftInMonth() {
  const now = new Date();
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return last - now.getDate();
}
