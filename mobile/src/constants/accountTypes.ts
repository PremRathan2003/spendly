import { Banknote, CreditCard, Landmark, PiggyBank, TrendingUp, Wallet } from "lucide-react-native";

// Kinds of wallet/account. The `key` is what's stored in the database.
export const ACCOUNT_TYPES = [
  { key: "Current account", label: "Current", Icon: Landmark },
  { key: "Savings", label: "Savings", Icon: PiggyBank },
  { key: "Cash", label: "Cash", Icon: Banknote },
  { key: "Credit card", label: "Card", Icon: CreditCard },
  { key: "Investments", label: "Investments", Icon: TrendingUp },
] as const;

export const typeIcon = (type: string) => ACCOUNT_TYPES.find((t) => t.key === type)?.Icon ?? Wallet;

export const ACCOUNT_COLORS = ["#22C55E", "#3B82F6", "#8B5CF6", "#EC4899", "#F97316", "#EAB308", "#14B8A6", "#64748B"];
