export type BuiltinCategory =
  | "groceries" | "eatingOut" | "transport" | "rent" | "bills"
  | "subscriptions" | "shopping" | "income" | "transfers" | "other";
/** A built-in category, or one of the user's own (keys like "c_1a2b3c4d"). */
export type CategoryKey = string;

export type CustomCategory = { key: string; label: string; icon: string; color: string; kind: "expense" | "income"; mine?: boolean };

export type Txn = {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // negative = expense, positive = income
  category: CategoryKey;
  accountId: string;
  source?: "manual" | "bank";
  labels?: string[];
  author?: string | null; // who added it, when it was someone else (shared wallets)
};

export type Account = {
  id: string; name: string; type: string; balance: number; color: string; source?: "manual" | "bank";
  role?: "owner" | "member"; // member = a shared wallet someone else owns
  members?: number;          // people in it when shared (0 = private)
  isDemo?: boolean;          // created by "Try sample data"
};
export type Invite = { id: string; accountName: string; invitedBy: string };
export type Member = { id: string; email: string; role: "owner" | "member"; status: "pending" | "active"; isMe: boolean };
export type Bank = { id: string; providerName: string; lastSyncedAt: string | null; accounts: number };
export type Budget = { category: CategoryKey; limit: number };

/** A one-off spending plan, e.g. "Spain trip": spend up to `amount` between two dates. */
export type Plan = {
  id: string; name: string; amount: number;
  start: string; end: string;          // YYYY-MM-DD, inclusive
  categories: CategoryKey[];           // empty = all spending counts
  color: string;
};
