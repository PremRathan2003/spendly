import { useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { PartyPopper } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Notice } from "@/components/ui/Notice";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORIES, EXPENSE_CATEGORIES } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CategoryKey } from "@/data/types";
import { errorMessage } from "@/lib/api";
import { fromISO } from "@/lib/date";
import { formatSigned } from "@/lib/format";

const shortDate = new Intl.DateTimeFormat("en-IE", { weekday: "short", day: "numeric", month: "short" });

// One-at-a-time flow for "other" transactions: tap a category → next one.
// Each choice is learned by the backend and applied to the same merchant.
export function ReviewSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { transactions, updateTransaction } = useData();
  const [queue, setQueue] = useState<string[]>([]);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [done, setDone] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [learned, setLearned] = useState<string | null>(null);

  // Snapshot the list when the sheet opens.
  useEffect(() => {
    if (!visible) return;
    setQueue(transactions.filter((t) => t.category === "other").map((t) => t.id));
    setSkipped(new Set());
    setDone(0);
    setError(null);
    setLearned(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Still-uncategorised items (others may have been fixed by a learned rule).
  const remaining = useMemo(() => {
    const byId = new Map(transactions.map((t) => [t.id, t]));
    return queue.map((id) => byId.get(id)).filter((t) => t && t.category === "other" && !skipped.has(t.id));
  }, [queue, transactions, skipped]);

  const txn = remaining[0];
  const total = queue.length || 1;
  const progress = (total - remaining.length) / total;

  const pick = async (c: CategoryKey) => {
    if (!txn || busy) return;
    setBusy(true);
    setError(null);
    try {
      const applied = await updateTransaction(txn.id, { category: c });
      setDone((d) => d + 1);
      setLearned(applied > 0 ? `Also sorted ${applied} more from ${txn.description}` : null);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const skip = () => {
    if (!txn) return;
    setSkipped((s) => new Set(s).add(txn.id));
    setLearned(null);
  };

  const cats: CategoryKey[] = !txn ? [] : txn.amount > 0 ? ["income", "transfers"] : [...EXPENSE_CATEGORIES.filter((c) => c !== "other"), "transfers"];

  return (
    <Sheet visible={visible} onClose={onClose} title="Review transactions">
      {txn ? (
        <>
          <View style={{ gap: spacing.xs }}>
            <ProgressBar value={progress} color={colors.accent} />
            <AppText variant="caption" color="muted">{remaining.length} left</AppText>
          </View>

          <View style={[styles.card, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="display" numeric color={txn.amount < 0 ? "text" : "success"}>{formatSigned(txn.amount)}</AppText>
            <AppText variant="subtitle" style={{ textAlign: "center" }}>{txn.description}</AppText>
            <AppText variant="caption" color="muted">{shortDate.format(fromISO(txn.date))}</AppText>
          </View>

          {learned && <AppText variant="caption" color="success">✓ {learned}</AppText>}
          {error && <Notice tone="danger" text={error} />}

          <View style={styles.wrap}>
            {cats.map((c) => {
              const { label, Icon, color } = CATEGORIES[c];
              return <Chip key={c} label={label} onPress={() => pick(c)} icon={<Icon size={14} color={color} />} />;
            })}
          </View>

          <Button title="Skip · keep as Other" variant="secondary" fullWidth onPress={skip} disabled={busy} />
        </>
      ) : (
        <View style={{ alignItems: "center", gap: spacing.md, paddingVertical: spacing.lg }}>
          <PartyPopper size={36} color={colors.accent} />
          <AppText variant="title">All caught up</AppText>
          <AppText color="muted" style={{ textAlign: "center" }}>
            {done > 0 ? `You sorted ${done} ${done === 1 ? "transaction" : "transactions"}. ` : ""}
            New ones from the same merchants will be sorted automatically.
          </AppText>
          <Button title="Done" fullWidth onPress={onClose} />
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", gap: spacing.xs, padding: spacing.lg, borderRadius: radius.lg },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
