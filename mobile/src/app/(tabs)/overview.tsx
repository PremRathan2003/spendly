import { ChartPie } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { EmptyState } from "@/components/ui/EmptyState";
import { useTheme } from "@/context/ThemeContext";

export default function Overview() {
  const { colors } = useTheme();
  return (
    <Screen title="Overview" subtitle="Where your money goes">
      <EmptyState
        icon={<ChartPie size={26} color={colors.accent} />}
        title="Spending insights appear here"
        text="Charts by category and month will show once you have a few transactions."
      />
    </Screen>
  );
}
