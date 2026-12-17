import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Href, router } from "expo-router";
import { CalendarClock, Landmark, Plus, Sparkles } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AreaChart } from "@/components/charts/AreaChart";
import { DonutChart } from "@/components/charts/DonutChart";
import { PairBarChart } from "@/components/charts/PairBarChart";
import { AddTransactionSheet } from "@/components/finance/AddTransactionSheet";
import { CategoryIcon } from "@/components/finance/CategoryIcon";
import { DashCard, Delta } from "@/components/finance/DashCard";
import { ReviewSheet } from "@/components/finance/ReviewSheet";
import { InviteCards } from "@/components/finance/InviteCards";
import { DemoBanner } from "@/components/finance/DemoBanner";
import { TransactionRow } from "@/components/finance/TransactionRow";
import { TransactionSheet } from "@/components/finance/TransactionSheet";
import { Welcome } from "@/components/finance/Welcome";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Segmented } from "@/components/ui/Segmented";
import { ProfileMenu } from "@/components/layout/ProfileMenu";
import { NOT_COUNTED } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useDisplayName } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Txn } from "@/data/types";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { fromISO } from "@/lib/date";
import { BANKING_ENABLED } from "@/lib/features";
import { formatEUR, formatEURWhole, formatSigned } from "@/lib/format";
import {
  balanceSeries, cashFlowBuckets, change, spendByCategoryIn, topMerchants, totals, upcomingPayments,
} from "@/lib/insights";
import { getPeriod, PERIODS, type PeriodKey } from "@/lib/period";

const short = new Intl.DateTimeFormat("en-IE", { day: "numeric", month: "short" });
const fmtDay = (iso: string) => short.format(fromISO(iso));

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  const { transactions, accounts, cat } = useData();
  const name = useDisplayName();
  const [periodKey, setPeriodKey] = useState<PeriodKey>("month");
  const [adding, setAdding] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [selected, setSelected] = useState<Txn | null>(null);

  const p = useMemo(() => getPeriod(periodKey), [periodKey]);
  const d = useMemo(() => {
    const balance = accounts.reduce((s, a) => s + a.balance, 0);
    return {
      balance,
      cur: totals(transactions, p.start, p.end),
      prev: totals(transactions, p.prevStart, p.prevEnd),
      series: balanceSeries(transactions, balance, p),
      flow: cashFlowBuckets(transactions, p),
      cats: spendByCategoryIn(transactions, p.start, p.end).map((c) => ({ ...c, ...cat(c.category) })),
      merchants: topMerchants(transactions, p.start, p.end, 4),
      upcoming: upcomingPayments(transactions, 4),
      recent: transactions.filter((t) => !NOT_COUNTED.includes(t.category)).slice(0, 5),
      toReview: transactions.filter((t) => t.category === "other").length,
    };
  }, [transactions, accounts, p, cat]);

  if (accounts.length === 0) {
    return <Screen subtitle={greeting()} title={name}><InviteCards /><Welcome /></Screen>;
  }

  const balDelta = d.balance - (d.series[0] ?? d.balance);
  const gap = isDesktop ? spacing.xl : spacing.lg;

  const addBtn = <Button title="Add transaction" onPress={() => setAdding(true)} icon={<Plus size={18} color={colors.onAccent} />} />;
  const bankBtn = (
    <Button title="Connect bank" variant="secondary" onPress={() => router.push("/accounts" as Href)}
      icon={<Landmark size={18} color={colors.text} />} />
  );

  return (
    <Screen subtitle={greeting()} title={name}
      right={isDesktop ? <View style={styles.row}>{BANKING_ENABLED && bankBtn}{addBtn}</View> : <ProfileMenu compact />}>
      <View style={{ gap }}>
        {/* Period picker */}
        <Segmented options={PERIODS} value={periodKey} onChange={setPeriodKey} stretch={!isDesktop} />

        <InviteCards />
        <DemoBanner />

        {/* Hero: balance + the three numbers that matter */}
        <Card style={{ padding: isDesktop ? spacing.xxl : spacing.lg, gap: spacing.xl }}>
          <View style={[styles.heroTop, !isDesktop && { flexDirection: "column", alignItems: "stretch" }]}>
            <View style={{ gap: spacing.xs }}>
              <AppText variant="caption" color="muted">Total balance</AppText>
              <AppText variant="display" numeric style={{ fontSize: isDesktop ? 44 : 36, lineHeight: isDesktop ? 52 : 44 }}>
                {formatEUR(d.balance)}
              </AppText>
              <AppText variant="caption" color={balDelta >= 0 ? "success" : "danger"}>
                {formatSigned(balDelta)} since {fmtDay(p.start)}
              </AppText>
            </View>
            <View style={[styles.stats, { borderColor: colors.border }]}>
              <Stat label="Spent" value={formatEUR(d.cur.expenses)}
                delta={<Delta value={change(d.cur.expenses, d.prev.expenses)} upIsGood={false} short />} />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Stat label="Income" value={formatEUR(d.cur.income)} tone="success"
                delta={<Delta value={change(d.cur.income, d.prev.income)} upIsGood short />} />
              <View style={[styles.divider, { backgroundColor: colors.border }]} />
              <Stat label="Net" value={formatSigned(d.cur.net)} tone={d.cur.net >= 0 ? "success" : "danger"}
                delta={<AppText variant="caption" color="muted">{p.label.toLowerCase()}</AppText>} />
            </View>
          </View>
          <AreaChart values={d.series} height={isDesktop ? 150 : 110} left={fmtDay(p.start)} right={fmtDay(p.end)} />
        </Card>

        {d.toReview > 0 && (
          <Card style={[styles.review, { borderColor: colors.accent }]}>
            <View style={[styles.bubble, { backgroundColor: colors.surfaceAlt }]}><Sparkles size={18} color={colors.accent} /></View>
            <View style={{ flex: 1, minWidth: 180 }}>
              <AppText variant="subtitle">{d.toReview} {d.toReview === 1 ? "transaction needs" : "transactions need"} a category</AppText>
              <AppText variant="caption" color="muted">Takes a minute. Spendly learns from each one.</AppText>
            </View>
            <Button title="Review" variant="secondary" onPress={() => setReviewing(true)} />
          </Card>
        )}

        <View style={[styles.grid, { gap }]}>
          {/* Spending breakdown */}
          <DashCard title="Where it went" hint={`By category · ${p.label.toLowerCase()}`} more="/overview">
            {d.cats.length === 0 ? (
              <AppText color="muted" style={styles.empty}>No spending in this period.</AppText>
            ) : (
              <View style={styles.split}>
                <DonutChart size={isDesktop ? 150 : 130} thickness={16} data={d.cats.map((c) => ({ value: c.amount, color: c.color }))}
                  label="Spent" value={formatEURWhole(d.cur.expenses)} />
                <View style={{ flex: 1, minWidth: 170, gap: spacing.md }}>
                  {d.cats.slice(0, 4).map((c) => (
                    <View key={c.category} style={styles.listRow}>
                      <View style={[styles.dot, { backgroundColor: c.color }]} />
                      <AppText style={{ flex: 1 }} numberOfLines={1}>{c.label}</AppText>
                      <AppText color="muted" numeric>{Math.round((c.amount / d.cur.expenses) * 100)}%</AppText>
                    </View>
                  ))}
                  {d.cats.length > 4 && <AppText variant="caption" color="muted">+{d.cats.length - 4} more</AppText>}
                </View>
              </View>
            )}
          </DashCard>

          {/* Cash flow */}
          <DashCard title="Money in & out" hint={p.bucket === "week" ? "Per week" : "Per month"} more="/overview">
            <PairBarChart data={d.flow} height={isDesktop ? 150 : 120} />
            <View style={[styles.row, { gap: spacing.lg }]}>
              <Legend color={colors.success} text={`In ${formatEURWhole(d.cur.income)}`} />
              <Legend color={colors.danger} text={`Out ${formatEURWhole(d.cur.expenses)}`} />
            </View>
          </DashCard>

          {/* Top merchants */}
          <DashCard title="Top merchants" hint={p.label} more="/transactions">
            {d.merchants.length === 0 ? (
              <AppText color="muted" style={styles.empty}>No spending in this period.</AppText>
            ) : (
              <View style={{ gap: spacing.lg }}>
                {d.merchants.map((m) => (
                  <ListItem key={m.name} category={m.category} title={m.name}
                    sub={`${cat(m.category).label} · ${m.count} ${m.count === 1 ? "payment" : "payments"}`}
                    amount={formatEUR(m.amount)} />
                ))}
              </View>
            )}
          </DashCard>

          {/* Upcoming */}
          <DashCard title="Coming up" hint="Repeating payments we spotted" more="/transactions">
            {d.upcoming.length === 0 ? (
              <View style={{ alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg }}>
                <CalendarClock size={26} color={colors.muted} />
                <AppText color="muted" style={{ textAlign: "center", maxWidth: 320 }}>
                  Subscriptions and bills appear here once they've repeated.
                </AppText>
              </View>
            ) : (
              <View style={{ gap: spacing.lg }}>
                {d.upcoming.map((u) => (
                  <ListItem key={u.name} category={u.category} title={u.name}
                    sub={`${u.inDays <= 0 ? "Today" : u.inDays === 1 ? "Tomorrow" : fmtDay(u.next)} · ${u.every === "week" ? "weekly" : "monthly"}`}
                    amount={formatEUR(u.amount)} />
                ))}
              </View>
            )}
          </DashCard>
        </View>

        {/* Recent */}
        <DashCard title="Recent activity" more="/transactions" full>
          <View style={{ marginHorizontal: isDesktop ? -spacing.xl : -spacing.lg, marginBottom: isDesktop ? -spacing.xl : -spacing.lg }}>
            {d.recent.length === 0 ? (
              <AppText color="muted" style={{ padding: spacing.lg }}>No transactions yet.</AppText>
            ) : d.recent.map((t, i) => <TransactionRow key={t.id} txn={t} last={i === d.recent.length - 1} onPress={setSelected} />)}
          </View>
        </DashCard>

        {!isDesktop && (
          <View style={styles.row}>
            <View style={{ flexGrow: 1 }}>{addBtn}</View>
            {BANKING_ENABLED && <View style={{ flexGrow: 1 }}>{bankBtn}</View>}
          </View>
        )}
      </View>

      <AddTransactionSheet visible={adding} onClose={() => setAdding(false)} />
      <TransactionSheet txn={selected} onClose={() => setSelected(null)} />
      <ReviewSheet visible={reviewing} onClose={() => setReviewing(false)} />
    </Screen>
  );
}

function Stat({ label, value, delta, tone }: { label: string; value: string; delta: React.ReactNode; tone?: "success" | "danger" }) {
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
      <AppText variant="caption" color="muted">{label}</AppText>
      <AppText variant="subtitle" numeric color={tone ?? "text"} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 19 }}>{value}</AppText>
      {delta}
    </View>
  );
}

function ListItem({ category, title, sub, amount }: { category: Txn["category"]; title: string; sub: string; amount: string }) {
  return (
    <View style={styles.listRow}>
      <CategoryIcon category={category} size={38} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <AppText variant="subtitle" style={{ fontSize: 15 }} numberOfLines={1}>{title}</AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>{sub}</AppText>
      </View>
      <AppText variant="subtitle" numeric style={{ fontSize: 15 }}>{amount}</AppText>
    </View>
  );
}

function Legend({ color, text }: { color: string; text: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <AppText variant="caption" color="muted" numeric>{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  heroTop: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: spacing.xl, flexWrap: "wrap" },
  stats: { flexDirection: "row", gap: spacing.lg, flexGrow: 1, maxWidth: 520 },
  divider: { width: 1, alignSelf: "stretch" },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  split: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing.xl },
  listRow: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  dot: { width: 10, height: 10, borderRadius: 5 },
  empty: { paddingVertical: spacing.xl, textAlign: "center" },
  review: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  bubble: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
