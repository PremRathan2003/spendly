import { ArrowLeftRight, ChartPie, CreditCard, Ellipsis, House, Settings, Target } from "lucide-react-native";

export const NAV_ITEMS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/accounts", label: "Accounts", Icon: CreditCard },
  { href: "/overview", label: "Overview", Icon: ChartPie },
  { href: "/budgets", label: "Budgets", Icon: Target },
  { href: "/more", label: "More", Icon: Ellipsis },
] as const;

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

// Desktop sidebar has room for more: Transactions gets its own entry, and More becomes Settings.
export const SIDEBAR_ITEMS = [
  { href: "/", label: "Home", Icon: House },
  { href: "/transactions", label: "Transactions", Icon: ArrowLeftRight },
  { href: "/accounts", label: "Accounts", Icon: CreditCard },
  { href: "/overview", label: "Overview", Icon: ChartPie },
  { href: "/budgets", label: "Budgets", Icon: Target },
  { href: "/more", label: "Settings", Icon: Settings },
] as const;
