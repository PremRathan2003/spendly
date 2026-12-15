import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Href, router } from "expo-router";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus, Sparkles } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AddTransactionSheet } from "@/components/finance/AddTransactionSheet";
import { Welcome } from "@/components/finance/Welcome";
import { TransactionRow } from "@/components/finance/TransactionRow";
import { TransactionSheet } from "@/components/finance/TransactionSheet";
import { ReviewSheet } from "@/components/finance/ReviewSheet";
import { NOT_COUNTED } from "@/constants/categories";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import type { Txn } from "@/data/types";
import { useTheme } from "@/context/ThemeContext";
import { useDisplayName } from "@/context/AuthContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { currentMonthKey, monthLong } from "@/lib/date";
import { formatEUR, formatSigned } from "@/lib/format";
import { monthTotals } from "@/lib/stats";
import { BANKING_ENABLED } from "@/lib/features";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  const { transactions, accounts } = useData();
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Txn | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const name = useDisplayName();

  const key = currentMonthKey();
  const { income, expenses, net } = monthTotals(transactions, key);
  const balance = accounts.reduce((s, a) => s + a.balance, 0);
  const recent = transactions.filter((t) => !NOT_COUNTED.includes(t.category)).slice(0, 6);
  const toReview = transactions.filter((t) => t.category === "other").length;

  if (accounts.length === 0) {
    return (
      <Screen subtitle={greeting()} title={name}>
        <Welcome />
      </Screen>
    );
  }

  const addBtn = <Button title="Add transaction" onPress={() => setAdding(true)} icon={<Plus size={18} color={colors.onAccent} />} />;
  const bankBtn = (
    <Button title="Connect bank" variant="secondary" onPress={() => router.push("/accounts" as Href)}
      icon={<Landmark size={18} color={colors.text} />} />
  );

  return (
    <Screen subtitle={greeting()} title={name}
      right={isDesktop ? <View style={styles.actions}>{BANKING_ENABLED && bankBtn}{addBtn}</View> : <ThemeToggle />}>
      <View style={styles.wrapRow}>
        <Card style={{ flexGrow: 2, flexShrink: 1, flexBasis: 280, minWidth: 0 }}>
          <AppText variant="label" color="muted">Total balance</AppText>
          <AppText variant="display" numeric style={{ marginTop: spacing.xs }}>{formatEUR(balance)}</AppText>
          <AppText variant="caption" color={net >= 0 ? "success" : "danger"}>
            {formatSigned(net)} cash flow in {monthLong(key)}
          </AppText>
        </Card>
        <StatCard label="Income" value={income} tone="success" />
        <StatCard label="Spent" value={-expenses} tone="danger" />
      </View>

      {toReview > 0 && (
        <Card style={styles.review}>
          <View style={[styles.iconBubble, { backgroundColor: colors.surfaceAlt }]}>
            <Sparkles size={18} color={colors.accent} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText variant="subtitle">
              {toReview} {toReview === 1 ? "transaction needs" : "transactions need"} a category
            </AppText>
            <AppText variant="caption" color="muted">Takes a minute. Spendly learns from each one.</AppText>
          </View>
          <Button title="Review" onPress={() => setReviewing(true)} />
        </Card>
      )}

      <Card padded={false}>
        <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
          <SectionHeader title="Recent transactions" action="See all" onAction={() => router.push("/transactions" as Href)} />
        </View>
        {recent.length === 0 ? (
          <View style={{ padding: spacing.lg, paddingTop: spacing.sm }}>
            <AppText color="muted">No transactions yet. Tap "Add transaction" to record your first one.</AppText>
          </View>
        ) : (
          recent.map((t, i) => <TransactionRow key={t.id} txn={t} last={i === recent.length - 1} onPress={setSelected} />)
        )}
      </Card>

      {!isDesktop && (
        <View style={styles.wrapRow}>
          <View style={{ flexGrow: 1 }}>
            <Button title="Add transaction" fullWidth onPress={() => setAdding(true)} icon={<Plus size={18} color={colors.onAccent} />} />
          </View>
          {BANKING_ENABLED && <View style={{ flexGrow: 1 }}>{bankBtn}</View>}
        </View>
      )}

      <AddTransactionSheet visible={adding} onClose={() => setAdding(false)} />
      <TransactionSheet txn={selected} onClose={() => setSelected(null)} />
      <ReviewSheet visible={reviewing} onClose={() => setReviewing(false)} />
    </Screen>
  );
}

function StatCard({ label, value, tone }: { label: string; value: number; tone: "success" | "danger" }) {
  const { colors } = useTheme();
  const Icon = tone === "success" ? ArrowDownLeft : ArrowUpRight;
  return (
    <Card style={{ flexGrow: 1, flexShrink: 1, flexBasis: 140, minWidth: 0 }}>
      <View style={[styles.iconBubble, { backgroundColor: colors.surfaceAlt }]}>
        <Icon size={16} color={colors[tone]} />
      </View>
      <AppText variant="caption" color="muted" style={{ marginTop: spacing.md }}>{label}</AppText>
      <AppText variant="title" numeric color={tone} numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 20 }}>
        {formatSigned(value)}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm },
  review: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  iconBubble: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
