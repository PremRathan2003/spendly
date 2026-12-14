import { StyleSheet, View } from "react-native";
import { TrendingDown, TrendingUp } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { BarChart } from "@/components/charts/BarChart";
import { DonutChart } from "@/components/charts/DonutChart";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { CATEGORIES } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { currentMonthKey, monthLong, shiftMonth } from "@/lib/date";
import { formatEUR, formatEURWhole, formatPct } from "@/lib/format";
import { lastMonths, monthTotals, spendByCategory } from "@/lib/stats";

export default function Overview() {
  const { colors } = useTheme();
  const { transactions } = useData();

  const key = currentMonthKey();
  const today = new Date().getDate();
  const spent = monthTotals(transactions, key).expenses;
  // fair comparison: last month up to the same day
  const prevSoFar = monthTotals(transactions, shiftMonth(key, -1), today).expenses;
  const change = prevSoFar > 0 ? (spent - prevSoFar) / prevSoFar : 0;
  const up = change > 0;

  const byCat = spendByCategory(transactions, key);
  const months = lastMonths(transactions, 6);
  const avg = months.slice(0, -1).reduce((s, m) => s + m.value, 0) / Math.max(1, months.length - 1);

  return (
    <Screen title="Overview" subtitle="Where your money goes">
      <Card>
        <AppText variant="label" color="muted">Spent in {monthLong(key)}</AppText>
        <AppText variant="display" numeric style={{ marginTop: spacing.xs }}>{formatEUR(spent)}</AppText>
        <View style={[styles.pill, { backgroundColor: up ? `${colors.danger}22` : `${colors.success}22` }]}>
          {up ? <TrendingUp size={14} color={colors.danger} /> : <TrendingDown size={14} color={colors.success} />}
          <AppText variant="caption" color={up ? "danger" : "success"}>
            {formatPct(Math.abs(change))} {up ? "more" : "less"} than this point last month
          </AppText>
        </View>
      </Card>

      <View style={styles.wrapRow}>
        <Card style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300, minWidth: 0, gap: spacing.lg }}>
          <AppText variant="subtitle">By category</AppText>
          <View style={{ alignItems: "center" }}>
            <DonutChart
              data={byCat.map((c) => ({ value: c.amount, color: CATEGORIES[c.category].color }))}
              label="Total" value={formatEURWhole(spent)} />
          </View>
          <View style={{ gap: spacing.md }}>
            {byCat.map((c) => (
              <View key={c.category} style={styles.legendRow}>
                <View style={[styles.dot, { backgroundColor: CATEGORIES[c.category].color }]} />
                <AppText style={{ flex: 1 }}>{CATEGORIES[c.category].label}</AppText>
                <AppText variant="caption" color="muted" numeric>{formatPct(spent ? c.amount / spent : 0)}</AppText>
                <AppText variant="subtitle" numeric style={{ fontSize: 15, minWidth: 84, textAlign: "right" }}>{formatEUR(c.amount)}</AppText>
              </View>
            ))}
          </View>
        </Card>

        <Card style={{ flexGrow: 1, flexShrink: 1, flexBasis: 300, minWidth: 0, gap: spacing.lg }}>
          <View>
            <AppText variant="subtitle">Last 6 months</AppText>
            <AppText variant="caption" color="muted">Average {formatEURWhole(avg)} a month</AppText>
          </View>
          <BarChart data={months} />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start", paddingHorizontal: spacing.sm + 2, paddingVertical: 4, borderRadius: radius.pill, marginTop: spacing.sm },
  legendRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
