export type CategoryKey =
  | "groceries" | "eatingOut" | "transport" | "rent" | "bills"
  | "subscriptions" | "shopping" | "income" | "transfers" | "other";

export type Txn = {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // negative = expense, positive = income
  category: CategoryKey;
  accountId: string;
  source?: "manual" | "bank";
};

export type Account = { id: string; name: string; type: string; balance: number; color: string; source?: "manual" | "bank" };
export type Bank = { id: string; providerName: string; lastSyncedAt: string | null; accounts: number };
export type Budget = { category: CategoryKey; limit: number };

/** A one-off spending plan, e.g. "Spain trip": spend up to `amount` between two dates. */
export type Plan = {
  id: string; name: string; amount: number;
  start: string; end: string;          // YYYY-MM-DD, inclusive
  categories: CategoryKey[];           // empty = all spending counts
  color: string;
};
