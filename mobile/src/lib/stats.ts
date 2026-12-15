import type { CategoryKey, Txn } from "@/data/types";
import { currentMonthKey, monthKey, monthShort, shiftMonth } from "./date";
import { NOT_COUNTED } from "@/constants/categories";

export function monthTotals(txns: Txn[], key: string, uptoDay = 31) {
  let income = 0;
  let expenses = 0;
  for (const t of txns) {
    if (monthKey(t.date) !== key) continue;
    if (Number(t.date.slice(8, 10)) > uptoDay) continue;
    if (NOT_COUNTED.includes(t.category)) continue;
    if (t.amount >= 0) income += t.amount;
    else expenses += -t.amount;
  }
  return { income, expenses, net: income - expenses };
}

export function spendByCategory(txns: Txn[], key: string) {
  const map = new Map<CategoryKey, number>();
  for (const t of txns) {
    if (t.amount >= 0 || monthKey(t.date) !== key || NOT_COUNTED.includes(t.category)) continue;
    map.set(t.category, (map.get(t.category) ?? 0) - t.amount);
  }
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

export function lastMonths(txns: Txn[], n = 6) {
  const cur = currentMonthKey();
  return Array.from({ length: n }, (_, i) => {
    const key = shiftMonth(cur, i - (n - 1));
    return { key, label: monthShort(key), value: monthTotals(txns, key).expenses };
  });
}
