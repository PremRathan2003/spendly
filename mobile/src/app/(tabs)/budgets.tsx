import { Target } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTheme } from "@/context/ThemeContext";

export default function Budgets() {
  const { colors } = useTheme();
  return (
    <Screen title="Budgets" subtitle="Monthly limits by category">
      <EmptyState
        icon={<Target size={26} color={colors.accent} />}
        title="No budgets yet"
        text="Set a monthly limit for groceries, transport or eating out and track it as you spend."
        action={<Button title="Create a budget" />}
      />
    </Screen>
  );
}
