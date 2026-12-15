import { fromISO, toISO, todayISO } from "./date";

export type PeriodKey = "month" | "lastMonth" | "3m" | "year";
export const PERIODS: { key: PeriodKey; label: string }[] = [
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "3m", label: "3 months" },
  { key: "year", label: "This year" },
];

export type Period = {
  key: PeriodKey;
  label: string;
  start: string; end: string;         // inclusive, YYYY-MM-DD
  prevStart: string; prevEnd: string; // the comparable period before
  bucket: "week" | "month";
};

export const addDays = (iso: string, n: number) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
const ymd = (y: number, m: number, d: number) => {
  const last = new Date(y, m + 1, 0).getDate(); // clamp e.g. 31 → 30
  return toISO(new Date(y, m, Math.min(d, last)));
};

export function getPeriod(key: PeriodKey): Period {
  const today = todayISO();
  const t = fromISO(today);
  const y = t.getFullYear(), m = t.getMonth(), d = t.getDate();
  const label = PERIODS.find((p) => p.key === key)!.label;

  switch (key) {
    case "lastMonth":
      return { key, label, start: ymd(y, m - 1, 1), end: ymd(y, m, 0), prevStart: ymd(y, m - 2, 1), prevEnd: ymd(y, m - 1, 0), bucket: "week" };
    case "3m":
      return { key, label, start: ymd(y, m - 2, 1), end: today, prevStart: ymd(y, m - 5, 1), prevEnd: ymd(y, m - 3, d), bucket: "month" };
    case "year":
      return { key, label, start: ymd(y, 0, 1), end: today, prevStart: ymd(y - 1, 0, 1), prevEnd: ymd(y - 1, m, d), bucket: "month" };
    default: // this month so far, compared with the same days of last month
      return { key, label, start: ymd(y, m, 1), end: today, prevStart: ymd(y, m - 1, 1), prevEnd: ymd(y, m - 1, d), bucket: "week" };
  }
}

/** Every day from start to end, inclusive. */
export function eachDay(start: string, end: string) {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
}
