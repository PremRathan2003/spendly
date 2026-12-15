// Numbers behind the Home dashboard cards.
import { CATEGORIES, NOT_COUNTED } from "@/constants/categories";
import type { CategoryKey, Txn } from "@/data/types";
import { fromISO, monthKey, monthShort, todayISO } from "./date";
import { addDays, eachDay, type Period } from "./period";

const counted = (t: Txn) => !NOT_COUNTED.includes(t.category);
const inRange = (t: Txn, a: string, b: string) => t.date >= a && t.date <= b;

export function totals(txns: Txn[], start: string, end: string) {
  let income = 0, expenses = 0;
  for (const t of txns) {
    if (!inRange(t, start, end) || !counted(t)) continue;
    if (t.amount >= 0) income += t.amount;
    else expenses -= t.amount;
  }
  return { income, expenses, net: income - expenses };
}

/** Relative change, or null when there's nothing to compare with. */
export const change = (cur: number, prev: number) => (prev > 0 ? (cur - prev) / prev : null);

/** End-of-day total balance for each day of the period (all accounts, transfers included). */
export function balanceSeries(txns: Txn[], current: number, p: Period) {
  const byDay = new Map<string, number>();
  let after = 0; // money that moved after the period ended
  for (const t of txns) {
    if (t.date > p.end) after += t.amount;
    else byDay.set(t.date, (byDay.get(t.date) ?? 0) + t.amount);
  }
  const days = eachDay(p.start, p.end);
  const out = new Array<number>(days.length);
  let running = current - after;
  for (let i = days.length - 1; i >= 0; i--) {
    out[i] = running;
    running -= byDay.get(days[i]) ?? 0;
  }
  return out;
}

/** Running total of income across the period, one point per day. */
export function cumulativeIncome(txns: Txn[], p: Period) {
  const byDay = new Map<string, number>();
  for (const t of txns) if (t.amount > 0 && counted(t) && inRange(t, p.start, p.end)) byDay.set(t.date, (byDay.get(t.date) ?? 0) + t.amount);
  let run = 0;
  return eachDay(p.start, p.end).map((d) => (run += byDay.get(d) ?? 0));
}

const dayMonth = new Intl.DateTimeFormat("en-IE", { day: "numeric", month: "short" });

/** Income vs spending per week (month views) or per month (longer views). */
export function cashFlowBuckets(txns: Txn[], p: Period) {
  const buckets: { label: string; start: string; end: string; income: number; expenses: number }[] = [];
  if (p.bucket === "week") {
    for (let s = p.start; s <= p.end; s = addDays(s, 7)) {
      const e = addDays(s, 6) > p.end ? p.end : addDays(s, 6);
      buckets.push({ label: dayMonth.format(fromISO(s)), start: s, end: e, income: 0, expenses: 0 });
    }
  } else {
    for (let s = p.start; s <= p.end; ) {
      const d = fromISO(s);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      const lastIso = `${monthKey(s)}-${String(last.getDate()).padStart(2, "0")}`;
      buckets.push({ label: monthShort(monthKey(s)), start: s, end: lastIso > p.end ? p.end : lastIso, income: 0, expenses: 0 });
      s = addDays(lastIso, 1);
    }
  }
  for (const t of txns) {
    if (!counted(t) || !inRange(t, p.start, p.end)) continue;
    const b = buckets.find((x) => t.date >= x.start && t.date <= x.end);
    if (!b) continue;
    if (t.amount >= 0) b.income += t.amount;
    else b.expenses -= t.amount;
  }
  return buckets;
}

export function spendByCategoryIn(txns: Txn[], start: string, end: string) {
  const map = new Map<CategoryKey, number>();
  for (const t of txns) {
    if (t.amount >= 0 || !counted(t) || !inRange(t, start, end)) continue;
    map.set(t.category, (map.get(t.category) ?? 0) - t.amount);
  }
  return [...map.entries()].map(([category, amount]) => ({ category, amount, ...CATEGORIES[category] })).sort((a, b) => b.amount - a.amount);
}

const merchantKey = (s: string) => s.toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

/** Where the money went: top merchants by spend in the period. */
export function topMerchants(txns: Txn[], start: string, end: string, n = 5) {
  const map = new Map<string, { name: string; amount: number; count: number; category: CategoryKey }>();
  for (const t of txns) {
    if (t.amount >= 0 || !counted(t) || !inRange(t, start, end)) continue;
    const k = merchantKey(t.description) || t.description;
    const m = map.get(k) ?? { name: t.description, amount: 0, count: 0, category: t.category };
    m.amount -= t.amount;
    m.count += 1;
    map.set(k, m);
  }
  return [...map.values()].sort((a, b) => b.amount - a.amount).slice(0, n);
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const daysBetween = (a: string, b: string) => Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86400000);

/** Spots repeating payments (weekly or monthly, similar amount) and predicts the next one. */
export function upcomingPayments(txns: Txn[], n = 5) {
  const today = todayISO();
  const since = addDays(today, -120);
  const groups = new Map<string, Txn[]>();
  for (const t of txns) {
    if (t.amount >= 0 || !counted(t) || t.date < since) continue;
    const k = merchantKey(t.description);
    if (!k) continue;
    groups.set(k, [...(groups.get(k) ?? []), t]);
  }
  const out: { name: string; amount: number; next: string; inDays: number; category: CategoryKey; every: "week" | "month" }[] = [];
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    const gaps = sorted.slice(1).map((t, i) => daysBetween(sorted[i].date, t.date));
    const gap = median(gaps);
    // Weekly needs 3+ payments that are all ~7 days apart; monthly needs 2+ ~a month apart.
    const weekly = sorted.length >= 3 && gaps.every((g) => g >= 5 && g <= 9);
    const monthly = gaps.every((g) => g >= 25 && g <= 35);
    const every = weekly ? "week" : monthly ? "month" : null;
    if (!every) continue;
    const amounts = sorted.map((t) => -t.amount);
    const typical = median(amounts);
    if (amounts.some((a) => Math.abs(a - typical) > Math.max(1, typical * 0.25))) continue; // not a steady amount
    const last = sorted[sorted.length - 1];
    let next = addDays(last.date, every === "week" ? 7 : Math.round(gap));
    while (next < today) next = addDays(next, every === "week" ? 7 : 30);
    out.push({ name: last.description, amount: typical, next, inDays: daysBetween(today, next), category: last.category, every });
  }
  return out.sort((a, b) => a.next.localeCompare(b.next)).slice(0, n);
}
