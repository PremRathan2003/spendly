import type { Account, Budget, CategoryKey, Txn } from "./types";
import { toISO } from "@/lib/date";

export const MOCK_ACCOUNTS: Account[] = [
  { id: "aib", name: "AIB Current", type: "Current account", balance: 1840.25, color: "#7C3AED" },
  { id: "revolut", name: "Revolut", type: "Personal", balance: 312.6, color: "#3B82F6" },
  { id: "boi", name: "Bank of Ireland", type: "Savings", balance: 4200, color: "#0EA5E9" },
];

export const MOCK_BUDGETS: Budget[] = [
  { category: "groceries", limit: 300 },
  { category: "eatingOut", limit: 120 },
  { category: "transport", limit: 100 },
  { category: "subscriptions", limit: 40 },
  { category: "shopping", limit: 150 },
];

// Small seeded random generator so the demo data is the same on every reload.
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

// ~7 months of realistic-looking transactions, newest first, relative to today.
export function generateTransactions(): Txn[] {
  const r = seeded(42);
  const out: Txn[] = [];
  let id = 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let back = 0; back < 200; back++) {
    const d = new Date(today);
    d.setDate(d.getDate() - back);
    const date = toISO(d);
    const dom = d.getDate();
    const dow = d.getDay();
    const add = (description: string, amount: number, category: CategoryKey, accountId = "aib") =>
      out.push({ id: `m${id++}`, date, description, amount: Math.round(amount * 100) / 100, category, accountId });

    if (dom === 10 || dom === 25) add("Salary", 1225, "income");
    if (dom === 1) add("Rent", -950, "rent");
    if (dom === 3) add("Netflix", -15.99, "subscriptions", "revolut");
    if (dom === 7) add("Spotify", -10.99, "subscriptions", "revolut");
    if (dom === 12) add("Electric Ireland", -(70 + r() * 30), "bills");
    if (dom === 18) add("Three Mobile", -20, "bills");
    if (dow === 6) add(r() > 0.5 ? "Tesco" : "Lidl", -(35 + r() * 45), "groceries");
    if (dow === 3 && r() > 0.3) add("Aldi", -(15 + r() * 20), "groceries");
    if (dow === 1) add("Leap Card top-up", -20, "transport");
    if (r() > 0.82) {
      const places = ["Deliveroo", "Just Eat", "Starbucks", "Supermac's"];
      add(places[Math.floor(r() * places.length)], -(6 + r() * 22), "eatingOut", "revolut");
    }
    if (r() > 0.93) {
      const shops = ["Penneys", "Amazon", "Smyths", "Boots"];
      add(shops[Math.floor(r() * shops.length)], -(12 + r() * 60), "shopping", "revolut");
    }
  }
  return out;
}
