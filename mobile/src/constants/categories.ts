import {
  ArrowLeftRight,
  Bus, CircleDashed, House, ShoppingBag, ShoppingCart, Tv, UtensilsCrossed, Wallet, Zap,
  type LucideIcon,
} from "lucide-react-native";
import type { CategoryKey } from "@/data/types";

export const CATEGORIES: Record<CategoryKey, { label: string; Icon: LucideIcon; color: string }> = {
  groceries: { label: "Groceries", Icon: ShoppingCart, color: "#22C55E" },
  eatingOut: { label: "Eating out", Icon: UtensilsCrossed, color: "#F97316" },
  transport: { label: "Transport", Icon: Bus, color: "#3B82F6" },
  rent: { label: "Rent", Icon: House, color: "#A855F7" },
  bills: { label: "Bills", Icon: Zap, color: "#EAB308" },
  subscriptions: { label: "Subscriptions", Icon: Tv, color: "#EC4899" },
  shopping: { label: "Shopping", Icon: ShoppingBag, color: "#14B8A6" },
  income: { label: "Income", Icon: Wallet, color: "#22C55E" },
  transfers: { label: "Transfers", Icon: ArrowLeftRight, color: "#64748B" },
  other: { label: "Other", Icon: CircleDashed, color: "#94A3B8" },
};

export const EXPENSE_CATEGORIES: CategoryKey[] = [
  "groceries", "eatingOut", "transport", "rent", "bills", "subscriptions", "shopping", "other",
];

// Money moving between your own accounts or to/from people: not counted as income or spending.
export const NOT_COUNTED: CategoryKey[] = ["transfers"];
