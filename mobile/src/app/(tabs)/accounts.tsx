import { CreditCard } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTheme } from "@/context/ThemeContext";

export default function Accounts() {
  const { colors } = useTheme();
  return (
    <Screen title="Accounts" subtitle="Your banks and balances">
      <EmptyState
        icon={<CreditCard size={26} color={colors.accent} />}
        title="No accounts connected yet"
        text="Connect AIB, Bank of Ireland, Revolut and more to see all your balances in one place."
        action={<Button title="Connect a bank" />}
      />
    </Screen>
  );
}
