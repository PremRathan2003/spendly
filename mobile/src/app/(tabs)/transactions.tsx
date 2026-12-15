import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { ArrowLeftRight, Plus, Search, SearchX } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AddTransactionSheet } from "@/components/finance/AddTransactionSheet";
import { TransactionRow } from "@/components/finance/TransactionRow";
import { TransactionSheet } from "@/components/finance/TransactionSheet";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { NOT_COUNTED } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import type { Txn } from "@/data/types";
import { useTheme } from "@/context/ThemeContext";
import { relativeDay } from "@/lib/date";
import { formatSigned } from "@/lib/format";

type Filter = "all" | "expense" | "income";

export default function Transactions() {
  const { colors } = useTheme();
  const { transactions, cat } = useData();
  const [label, setLabel] = useState<string | null>(null);
  const allLabels = useMemo(() => {
    const n = new Map<string, number>();
    for (const t of transactions) for (const l of t.labels ?? []) n.set(l, (n.get(l) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l).slice(0, 12);
  }, [transactions]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [showTransfers, setShowTransfers] = useState(false);
  const [limit, setLimit] = useState(20); // number of days shown
  const [adding, setAdding] = useState(false);
  const [selected, setSelected] = useState<Txn | null>(null);

  const { groups, hidden } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: { date: string; items: Txn[]; total: number }[] = [];
    let hidden = 0;
    for (const t of transactions) {
      // Transfers/top-ups are hidden unless toggled on (a search always finds them).
      if (!showTransfers && !q && !label && NOT_COUNTED.includes(t.category)) { hidden++; continue; }
      if (filter === "expense" && t.amount >= 0) continue;
      if (filter === "income" && t.amount < 0) continue;
      if (label && !(t.labels ?? []).includes(label)) continue;
      if (q && !t.description.toLowerCase().includes(q) && !cat(t.category).label.toLowerCase().includes(q)
        && !(t.labels ?? []).some((l) => `#${l}`.includes(q))) continue;
      const last = out[out.length - 1];
      if (last && last.date === t.date) { last.items.push(t); last.total += t.amount; }
      else out.push({ date: t.date, items: [t], total: t.amount });
    }
    return { groups: out, hidden };
  }, [transactions, query, filter, showTransfers, label, cat]);

  return (
    <Screen title="Transactions" subtitle="Everything in and out"
      right={<Button title="Add" onPress={() => setAdding(true)} icon={<Plus size={18} color={colors.onAccent} />} />}>
      <Input icon={<Search size={18} color={colors.muted} />} placeholder="Search by name, category or #label"
        value={query} onChangeText={setQuery} autoCorrect={false} />
      <View style={styles.chips}>
        <Chip label="All" selected={filter === "all"} onPress={() => setFilter("all")} />
        <Chip label="Expenses" selected={filter === "expense"} onPress={() => setFilter("expense")} />
        <Chip label="Income" selected={filter === "income"} onPress={() => setFilter("income")} />
        <Chip label="Transfers" selected={showTransfers} onPress={() => setShowTransfers((v) => !v)}
          icon={<ArrowLeftRight size={14} color={showTransfers ? colors.onAccent : colors.muted} />} />
      </View>
      {allLabels.length > 0 && (
        <View style={styles.chips}>
          {allLabels.map((l) => (
            <Chip key={l} label={`#${l}`} selected={label === l} onPress={() => setLabel(label === l ? null : l)} />
          ))}
        </View>
      )}
      {hidden > 0 && (
        <AppText variant="caption" color="muted">
          {hidden} transfers and top-ups hidden · they don't count as spending.{" "}
          <AppText variant="caption" color="accent" onPress={() => setShowTransfers(true)} accessibilityRole="button">Show</AppText>
        </AppText>
      )}

      {groups.length === 0 ? (
        <EmptyState icon={<SearchX size={26} color={colors.muted} />} title="No matching transactions"
          text="Try a different search or filter." />
      ) : (
        groups.slice(0, limit).map((g) => (
          <View key={g.date} style={{ gap: spacing.sm }}>
            <View style={styles.dayHeader}>
              <AppText variant="label" color="muted">{relativeDay(g.date)}</AppText>
              <AppText variant="caption" color="muted" numeric>{formatSigned(g.total)}</AppText>
            </View>
            <Card padded={false}>
              {g.items.map((t, i) => <TransactionRow key={t.id} txn={t} meta="account" last={i === g.items.length - 1} onPress={setSelected} />)}
            </Card>
          </View>
        ))
      )}

      {groups.length > limit && <Button title="Show more" variant="secondary" onPress={() => setLimit((l) => l + 20)} />}
      <AddTransactionSheet visible={adding} onClose={() => setAdding(false)} />
      <TransactionSheet txn={selected} onClose={() => setSelected(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", gap: spacing.sm, flexWrap: "wrap" },
  dayHeader: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: spacing.xs },
});
