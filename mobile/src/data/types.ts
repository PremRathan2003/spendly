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
