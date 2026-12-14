import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Plus, Target } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { BudgetSheet } from "@/components/finance/BudgetSheet";
import { CategoryIcon } from "@/components/finance/CategoryIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CATEGORIES } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import type { Budget } from "@/data/types";
import { currentMonthKey, daysLeftInMonth, monthLong } from "@/lib/date";
import { formatEUR, formatEURWhole } from "@/lib/format";
import { spendByCategory } from "@/lib/stats";

export default function Budgets() {
  const { colors } = useTheme();
  const { budgets, transactions } = useData();
  const { isDesktop } = useBreakpoint();
  const [sheet, setSheet] = useState<{ open: boolean; editing: Budget | null }>({ open: false, editing: null });
  const openNew = () => setSheet({ open: true, editing: null });
  const key = currentMonthKey();
  const spentMap = new Map(spendByCategory(transactions, key).map((c) => [c.category, c.amount]));

  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spentMap.get(b.category) ?? 0), 0);

  const statusColor = (pct: number) => (pct < 0.75 ? colors.accent : pct < 1 ? colors.warning : colors.danger);

  return (
    <Screen title="Budgets" subtitle={`${monthLong(key)} · ${daysLeftInMonth()} days left`}
      right={<Button title={isDesktop ? "New budget" : "New"} variant="secondary" onPress={openNew} icon={<Plus size={18} color={colors.text} />} />}>
      {budgets.length === 0 ? (
        <EmptyState icon={<Target size={26} color={colors.accent} />} title="No budgets yet"
          text="Set a monthly limit for groceries, eating out or transport and watch it fill up as you spend."
          action={<Button title="Create a budget" onPress={openNew} />} />
      ) : (
      <>
      <Card style={{ gap: spacing.sm }}>
        <AppText variant="label" color="muted">Left to spend</AppText>
        <AppText variant="display" numeric>{formatEUR(Math.max(totalLimit - totalSpent, 0))}</AppText>
        <ProgressBar value={totalLimit ? totalSpent / totalLimit : 0} color={statusColor(totalLimit ? totalSpent / totalLimit : 0)} />
        <AppText variant="caption" color="muted">{formatEURWhole(totalSpent)} of {formatEURWhole(totalLimit)} budgeted</AppText>
      </Card>

      <View style={styles.grid}>
        {budgets.map((b) => {
          const spent = spentMap.get(b.category) ?? 0;
          const pct = spent / b.limit;
          const over = spent > b.limit;
          return (
            <Pressable key={b.category} accessibilityRole="button" onPress={() => setSheet({ open: true, editing: b })}
              style={({ pressed }) => [{ flexGrow: 1, flexShrink: 1, flexBasis: 280, minWidth: 0 }, pressed && { opacity: 0.85 }]}>
            <Card style={{ gap: spacing.md }}>
              <View style={styles.head}>
                <CategoryIcon category={b.category} />
                <View style={{ flex: 1 }}>
                  <AppText variant="subtitle" style={{ fontSize: 15 }}>{CATEGORIES[b.category].label}</AppText>
                  <AppText variant="caption" color="muted" numeric>{formatEUR(spent)} of {formatEURWhole(b.limit)}</AppText>
                </View>
                <AppText variant="subtitle" numeric color={over ? "danger" : "text"}>{Math.round(pct * 100)}%</AppText>
              </View>
              <ProgressBar value={pct} color={statusColor(pct)} />
              <AppText variant="caption" color={over ? "danger" : "muted"}>
                {over ? `${formatEUR(spent - b.limit)} over budget` : `${formatEUR(b.limit - spent)} left`}
              </AppText>
            </Card>
            </Pressable>
          );
        })}
      </View>
      </>
      )}
      <BudgetSheet visible={sheet.open} editing={sheet.editing} onClose={() => setSheet({ open: false, editing: null })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
