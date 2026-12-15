import {
  ArrowLeftRight, Baby, Beer, Book, Briefcase, Bus, Car, CircleDashed, Coffee, Dumbbell, Fuel, Gamepad2, Gift,
  GraduationCap, Heart, House, Music, PawPrint, PiggyBank, Pill, Plane, Scissors, Shirt, ShoppingBag, ShoppingCart,
  Smartphone, Sparkles, Tag, Tv, UtensilsCrossed, Wallet, Wrench, Zap,
  type LucideIcon,
} from "lucide-react-native";
import type { BuiltinCategory, CategoryKey, CustomCategory } from "@/data/types";

export type CategoryInfo = { key: CategoryKey; label: string; Icon: LucideIcon; color: string; custom?: boolean };

export const CATEGORIES: Record<BuiltinCategory, Omit<CategoryInfo, "key">> = {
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

/** Icons you can pick for your own categories (names match the backend). */
export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  tag: Tag, heart: Heart, gift: Gift, plane: Plane, car: Car, fuel: Fuel, coffee: Coffee, beer: Beer,
  dumbbell: Dumbbell, graduation: GraduationCap, baby: Baby, paw: PawPrint, gamepad: Gamepad2, music: Music,
  book: Book, shirt: Shirt, scissors: Scissors, pill: Pill, home: House, wrench: Wrench, phone: Smartphone,
  briefcase: Briefcase, piggy: PiggyBank, sparkles: Sparkles,
};

export const CATEGORY_COLORS = ["#8B5CF6", "#EC4899", "#F97316", "#EAB308", "#22C55E", "#14B8A6", "#3B82F6", "#64748B"];

/** Build a lookup that knows the built-in categories plus the user's own. */
export function makeCategoryLookup(custom: CustomCategory[]) {
  const mine = new Map(custom.map((c) => [c.key, c]));
  return (key: CategoryKey): CategoryInfo => {
    const b = CATEGORIES[key as BuiltinCategory];
    if (b) return { key, ...b };
    const c = mine.get(key);
    if (c) return { key, label: c.label, color: c.color, Icon: CATEGORY_ICONS[c.icon] ?? Tag, custom: true };
    return { key, ...CATEGORIES.other }; // e.g. a category that was just deleted
  };
}
