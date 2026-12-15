import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Landmark, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORIES, EXPENSE_CATEGORIES } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CategoryKey, Txn } from "@/data/types";
import { errorMessage } from "@/lib/api";
import { fromISO } from "@/lib/date";
import { formatSigned } from "@/lib/format";

const longDate = new Intl.DateTimeFormat("en-IE", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// Tap a transaction → see details, change its category, or delete it (manual ones only).
export function TransactionSheet({ txn, onClose }: { txn: Txn | null; onClose: () => void }) {
  const { colors } = useTheme();
  const { accounts, updateTransaction, deleteTransaction } = useData();
  const [category, setCategory] = useState<CategoryKey>("other");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (txn) setCategory(txn.category);
    setConfirming(false);
    setError(null);
    setSaved(null);
  }, [txn]);

  if (!txn) return null;
  const account = accounts.find((a) => a.id === txn.accountId);
  const fromBank = txn.source === "bank";
  const cats: CategoryKey[] = txn.amount > 0 ? ["income", "transfers", "other"] : [...EXPENSE_CATEGORIES, "transfers"];

  const changeCategory = async (c: CategoryKey) => {
    const prev = category;
    setCategory(c);
    setError(null);
    try {
      const applied = await updateTransaction(txn.id, { category: c });
      setSaved(applied > 0
        ? `✓ Saved · also applied to ${applied} other ${applied === 1 ? "transaction" : "transactions"} from ${txn.description}`
        : fromBank ? "✓ Saved · future ones from this merchant too" : "✓ Saved");
    } catch (e) {
      setCategory(prev);
      setError(errorMessage(e));
    }
  };

  const remove = async () => {
    if (!confirming) return setConfirming(true);
    setBusy(true);
    try {
      await deleteTransaction(txn.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet visible={!!txn} onClose={onClose} title="Transaction">
      <View style={{ alignItems: "center", gap: spacing.xs, paddingVertical: spacing.sm }}>
        <AppText variant="display" numeric color={txn.amount < 0 ? "text" : "success"}>{formatSigned(txn.amount)}</AppText>
        <AppText variant="subtitle">{txn.description}</AppText>
        <AppText variant="caption" color="muted">{longDate.format(fromISO(txn.date))}</AppText>
      </View>

      <View style={[styles.meta, { backgroundColor: colors.surfaceAlt }]}>
        <Row label="Account" value={account?.name ?? "—"} />
        <Row label="Source" value={fromBank ? "Imported from your bank" : "Added manually"}
          icon={fromBank ? <Landmark size={14} color={colors.accent} /> : undefined} />
      </View>

      <View style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <AppText variant="caption" color="muted">Category</AppText>
          {saved && <AppText variant="caption" color="success" style={{ flexShrink: 1, textAlign: "right" }}>{saved}</AppText>}
        </View>
        <View style={styles.wrap}>
          {cats.map((c) => {
            const { label, Icon, color } = CATEGORIES[c];
            const sel = category === c;
            return <Chip key={c} label={label} selected={sel} onPress={() => changeCategory(c)}
              icon={<Icon size={14} color={sel ? colors.onAccent : color} />} />;
          })}
        </View>
      </View>

      {error && <Notice tone="danger" text={error} />}

      {fromBank ? (
        <AppText variant="caption" color="muted">
          Bank transactions can't be deleted here (they'd come back on the next sync), but you can change the category.
        </AppText>
      ) : (
        <Button
          title={confirming ? "Tap again to delete permanently" : "Delete transaction"}
          variant={confirming ? "danger" : "secondary"}
          loading={busy}
          fullWidth
          icon={<Trash2 size={16} color={confirming ? "#FFFFFF" : colors.danger} />}
          onPress={remove}
        />
      )}
    </Sheet>
  );
}

function Row({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md }}>
      <AppText variant="caption" color="muted">{label}</AppText>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}>
        {icon}
        <AppText variant="caption" numberOfLines={1}>{value}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  meta: { padding: spacing.md, borderRadius: radius.md, gap: spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
