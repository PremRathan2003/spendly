import React from "react";
import { StyleSheet, View } from "react-native";
import { ArrowDownLeft, ArrowUpRight, Landmark, Plus, ShoppingCart, Tv } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import { formatEUR, formatSigned } from "@/lib/format";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function Home() {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();

  const desktopActions = (
    <View style={styles.actions}>
      <Button title="Connect bank" variant="secondary" icon={<Landmark size={18} color={colors.text} />} />
      <Button title="Add transaction" icon={<Plus size={18} color={colors.onAccent} />} />
    </View>
  );

  return (
    <Screen subtitle={greeting()} title="Prem" right={isDesktop ? desktopActions : <ThemeToggle />}>
      {/* Balance + income/expenses: one row on desktop, stacked on phone */}
      <View style={styles.wrapRow}>
        <Card style={{ flexGrow: 2, flexBasis: 320 }}>
          <AppText variant="label" color="muted">Total balance</AppText>
          <AppText variant="display" numeric style={{ marginTop: spacing.xs }}>{formatEUR(2340)}</AppText>
          <AppText variant="caption" color="muted">Cash flow this month</AppText>
        </Card>
        <StatCard label="Income" value={3200} tone="success" />
        <StatCard label="Expenses" value={-860} tone="danger" />
      </View>

      <Card padded={false}>
        <View style={{ padding: spacing.lg, paddingBottom: spacing.sm }}>
          <AppText variant="subtitle">Recent transactions</AppText>
        </View>
        <TxnRow icon={<ShoppingCart size={18} color={colors.text} />} name="Tesco" meta="Groceries · Today" amount={-25} />
        <TxnRow icon={<Tv size={18} color={colors.text} />} name="Netflix" meta="Subscriptions · Yesterday" amount={-15.99} last />
      </Card>

      {!isDesktop && (
        <View style={styles.wrapRow}>
          <View style={{ flexGrow: 1 }}>
            <Button title="Add transaction" fullWidth icon={<Plus size={18} color={colors.onAccent} />} />
          </View>
          <View style={{ flexGrow: 1 }}>
            <Button title="Connect bank" variant="secondary" fullWidth />
          </View>
        </View>
      )}
    </Screen>
  );
}

function StatCard({ label, value, tone }: { label: string; value: number; tone: "success" | "danger" }) {
  const { colors } = useTheme();
  const Icon = tone === "success" ? ArrowDownLeft : ArrowUpRight;
  return (
    <Card style={{ flexGrow: 1, flexBasis: 150 }}>
      <View style={[styles.iconBubble, { backgroundColor: colors.surfaceAlt }]}>
        <Icon size={16} color={colors[tone]} />
      </View>
      <AppText variant="caption" color="muted" style={{ marginTop: spacing.md }}>{label}</AppText>
      <AppText variant="title" numeric color={tone}>{formatSigned(value)}</AppText>
    </Card>
  );
}

function TxnRow({ icon, name, meta, amount, last }: {
  icon: React.ReactNode; name: string; meta: string; amount: number; last?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.txn, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <View style={[styles.iconBubble, { backgroundColor: colors.surfaceAlt }]}>{icon}</View>
      <View style={{ flex: 1 }}>
        <AppText variant="subtitle" style={{ fontSize: 15 }}>{name}</AppText>
        <AppText variant="caption" color="muted">{meta}</AppText>
      </View>
      <AppText variant="subtitle" numeric color={amount < 0 ? "danger" : "success"}>{formatSigned(amount)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  actions: { flexDirection: "row", gap: spacing.sm },
  iconBubble: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  txn: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
