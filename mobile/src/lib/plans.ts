import { NOT_COUNTED } from "@/constants/categories";
import type { Plan, Txn } from "@/data/types";
import { fromISO, todayISO } from "./date";

const days = (a: string, b: string) => Math.round((fromISO(b).getTime() - fromISO(a).getTime()) / 86400000);

/** How a plan is going: spent so far, what's left, and a safe amount per remaining day. */
export function planStats(plan: Plan, txns: Txn[]) {
  const today = todayISO();
  let spent = 0;
  for (const t of txns) {
    if (t.amount >= 0 || t.date < plan.start || t.date > plan.end || NOT_COUNTED.includes(t.category)) continue;
    if (plan.categories.length && !plan.categories.includes(t.category)) continue;
    spent -= t.amount;
  }
  const length = days(plan.start, plan.end) + 1;
  const status: "upcoming" | "active" | "ended" = today < plan.start ? "upcoming" : today > plan.end ? "ended" : "active";
  const daysLeft = status === "upcoming" ? length : status === "active" ? days(today, plan.end) + 1 : 0;
  const left = plan.amount - spent;
  return {
    spent, left, length, status, daysLeft,
    startsIn: status === "upcoming" ? days(today, plan.start) : 0,
    perDay: daysLeft > 0 ? Math.max(left, 0) / daysLeft : 0,
    pct: plan.amount > 0 ? spent / plan.amount : 0,
  };
}
