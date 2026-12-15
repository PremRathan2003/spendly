import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { CalendarRange, Plus, Target } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { BudgetSheet } from "@/components/finance/BudgetSheet";
import { CategoryIcon } from "@/components/finance/CategoryIcon";
import { PlanSheet } from "@/components/finance/PlanSheet";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { CATEGORIES } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Budget, Plan } from "@/data/types";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { currentMonthKey, daysLeftInMonth, fromISO, monthLong } from "@/lib/date";
import { formatEUR, formatEURWhole } from "@/lib/format";
import { planStats } from "@/lib/plans";
import { spendByCategory } from "@/lib/stats";

const short = new Intl.DateTimeFormat("en-IE", { day: "numeric", month: "short" });
const range = (p: Plan) => (p.start === p.end ? short.format(fromISO(p.start)) : `${short.format(fromISO(p.start))} – ${short.format(fromISO(p.end))}`);
const perDayText = (amount: number, days: number) => `${formatEUR(amount)} a day for ${days} ${days === 1 ? "day" : "days"}`;

export default function Budgets() {
  const { colors } = useTheme();
  const { budgets, plans, transactions } = useData();
  const { isDesktop } = useBreakpoint();
  const [budgetSheet, setBudgetSheet] = useState<{ open: boolean; editing: Budget | null }>({ open: false, editing: null });
  const [planSheet, setPlanSheet] = useState<{ open: boolean; editing: Plan | null }>({ open: false, editing: null });

  const key = currentMonthKey();
  const daysLeft = daysLeftInMonth() + 1; // including today
  const spentMap = new Map(spendByCategory(transactions, key).map((c) => [c.category, c.amount]));
  const totalLimit = budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = budgets.reduce((s, b) => s + (spentMap.get(b.category) ?? 0), 0);
  const totalLeft = Math.max(totalLimit - totalSpent, 0);

  const statusColor = (pct: number) => (pct < 0.75 ? colors.accent : pct < 1 ? colors.warning : colors.danger);
  const gap = isDesktop ? spacing.xl : spacing.lg;

  return (
    <Screen title="Budgets" subtitle={`${monthLong(key)} · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left`}
      right={<Button title={isDesktop ? "New budget" : "Budget"} variant="secondary" onPress={() => setBudgetSheet({ open: true, editing: null })}
        icon={<Plus size={18} color={colors.text} />} />}>
      <View style={{ gap }}>
        {/* Summary */}
        {budgets.length > 0 && (
          <Card style={{ padding: isDesktop ? spacing.xxl : spacing.lg, gap: spacing.md }}>
            <AppText variant="caption" color="muted">Left to spend this month</AppText>
            <AppText variant="display" numeric style={{ fontSize: isDesktop ? 44 : 36, lineHeight: isDesktop ? 52 : 44 }}>{formatEUR(totalLeft)}</AppText>
            <View style={[styles.pill, { backgroundColor: colors.surfaceAlt }]}>
              <AppText variant="subtitle" style={{ fontSize: 14 }}>≈ {perDayText(totalLeft / daysLeft, daysLeft)}</AppText>
            </View>
            <ProgressBar value={totalLimit ? totalSpent / totalLimit : 0} color={statusColor(totalLimit ? totalSpent / totalLimit : 0)} />
            <AppText variant="caption" color="muted">{formatEURWhole(totalSpent)} of {formatEURWhole(totalLimit)} spent across {budgets.length} {budgets.length === 1 ? "budget" : "budgets"}</AppText>
          </Card>
        )}

        {/* Monthly budgets */}
        <Section title="Monthly budgets" hint="Reset on the 1st of every month" />
        {budgets.length === 0 ? (
          <EmptyCard icon={<Target size={22} color={colors.accent} />} title="No monthly budgets yet"
            text="Set a limit for groceries, eating out or transport, and Spendly shows what's left for each day."
            action="Create a budget" onPress={() => setBudgetSheet({ open: true, editing: null })} />
        ) : (
          <View style={[styles.grid, { gap: spacing.md }]}>
            {budgets.map((b) => {
              const spent = spentMap.get(b.category) ?? 0;
              const pct = spent / b.limit;
              const over = spent > b.limit;
              return (
                <Tile key={b.category} onPress={() => setBudgetSheet({ open: true, editing: b })}>
                  <View style={styles.head}>
                    <CategoryIcon category={b.category} size={40} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <AppText variant="subtitle" style={{ fontSize: 15 }}>{CATEGORIES[b.category].label}</AppText>
                      <AppText variant="caption" color="muted" numeric>{formatEUR(spent)} of {formatEURWhole(b.limit)}</AppText>
                    </View>
                    <AppText variant="subtitle" numeric color={over ? "danger" : "text"}>{Math.round(pct * 100)}%</AppText>
                  </View>
                  <ProgressBar value={pct} color={statusColor(pct)} />
                  <AppText variant="caption" color={over ? "danger" : "muted"}>
                    {over ? `${formatEUR(spent - b.limit)} over budget` : `${formatEUR(b.limit - spent)} left · ${formatEUR((b.limit - spent) / daysLeft)}/day`}
                  </AppText>
                </Tile>
              );
            })}
          </View>
        )}

        {/* Plans */}
        <Section title="Plans" hint="One-off budgets for a trip, a holiday or an event"
          action={<Button title="New plan" variant="ghost" onPress={() => setPlanSheet({ open: true, editing: null })}
            icon={<Plus size={16} color={colors.text} />} />} />
        {plans.length === 0 ? (
          <EmptyCard icon={<CalendarRange size={22} color={colors.accent} />} title="Planning something?"
            text="Make a plan like “Spain trip · €800 · 3–10 March” and see how much you can spend each day."
            action="Create a plan" onPress={() => setPlanSheet({ open: true, editing: null })} />
        ) : (
          <View style={[styles.grid, { gap: spacing.md }]}>
            {plans.map((p) => {
              const s = planStats(p, transactions);
              const over = s.left < 0;
              return (
                <Tile key={p.id} onPress={() => setPlanSheet({ open: true, editing: p })}>
                  <View style={styles.head}>
                    <View style={[styles.planIcon, { backgroundColor: `${p.color}26` }]}>
                      <CalendarRange size={20} color={p.color} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <AppText variant="subtitle" style={{ fontSize: 15 }} numberOfLines={1}>{p.name}</AppText>
                      <AppText variant="caption" color="muted">
                        {range(p)} · {p.categories.length ? p.categories.map((c) => CATEGORIES[c].label).join(", ") : "All spending"}
                      </AppText>
                    </View>
                    <StatusTag status={s.status} />
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "baseline", gap: spacing.sm }}>
                    <AppText variant="title" numeric color={over ? "danger" : "text"}>{formatEUR(Math.abs(s.left))}</AppText>
                    <AppText variant="caption" color="muted">{over ? "over" : "left"} of {formatEURWhole(p.amount)}</AppText>
                  </View>
                  <ProgressBar value={s.pct} color={s.status === "upcoming" ? colors.border : over ? colors.danger : p.color} />
                  <AppText variant="caption" color={over ? "danger" : "muted"}>
                    {s.status === "upcoming"
                      ? `Starts ${s.startsIn === 1 ? "tomorrow" : `in ${s.startsIn} days`} · ${perDayText(s.perDay, s.daysLeft)}`
                      : s.status === "active"
                        ? (over ? `${formatEUR(-s.left)} over plan` : `≈ ${perDayText(s.perDay, s.daysLeft)}`)
                        : `Finished · spent ${formatEUR(s.spent)}`}
                  </AppText>
                </Tile>
              );
            })}
          </View>
        )}
      </View>

      <BudgetSheet visible={budgetSheet.open} editing={budgetSheet.editing} onClose={() => setBudgetSheet({ open: false, editing: null })} />
      <PlanSheet visible={planSheet.open} editing={planSheet.editing} onClose={() => setPlanSheet({ open: false, editing: null })} />
    </Screen>
  );
}

function Section({ title, hint, action }: { title: string; hint: string; action?: React.ReactNode }) {
  return (
    <View style={[styles.head, { marginBottom: -spacing.sm }]}>
      <View style={{ flex: 1 }}>
        <AppText variant="subtitle" style={{ fontSize: 17 }}>{title}</AppText>
        <AppText variant="caption" color="muted">{hint}</AppText>
      </View>
      {action}
    </View>
  );
}

function Tile({ children, onPress }: { children: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => [{ flexGrow: 1, flexShrink: 1, flexBasis: 300, minWidth: 0 }, pressed && { opacity: 0.85 }]}>
      <Card style={{ gap: spacing.md, padding: spacing.lg }}>{children}</Card>
    </Pressable>
  );
}

function EmptyCard({ icon, title, text, action, onPress }: { icon: React.ReactNode; title: string; text: string; action: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Card style={[styles.head, { flexWrap: "wrap", borderStyle: "dashed" }]}>
      <View style={[styles.planIcon, { backgroundColor: colors.surfaceAlt }]}>{icon}</View>
      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
        <AppText variant="subtitle">{title}</AppText>
        <AppText variant="caption" color="muted">{text}</AppText>
      </View>
      <Button title={action} variant="secondary" onPress={onPress} />
    </Card>
  );
}

function StatusTag({ status }: { status: "upcoming" | "active" | "ended" }) {
  const { colors } = useTheme();
  const label = status === "upcoming" ? "Upcoming" : status === "active" ? "Active" : "Ended";
  const fg = status === "active" ? colors.accent : colors.muted;
  return (
    <View style={[styles.tag, { borderColor: status === "active" ? colors.accent : colors.border }]}>
      <AppText variant="caption" style={{ color: fg, fontWeight: "600" }}>{label}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap" },
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  pill: { alignSelf: "flex-start", paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.pill },
  planIcon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  tag: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, borderWidth: 1 },
});
