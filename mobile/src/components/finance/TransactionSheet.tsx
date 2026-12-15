import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Hash, Landmark, Plus, Trash2, X } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { Input } from "@/components/ui/Input";
import { CategorySheet } from "./CategorySheet";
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
  const { accounts, transactions, updateTransaction, deleteTransaction, cat, expenseKeys, incomeKeys } = useData();
  const [labels, setLabels] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [newCat, setNewCat] = useState(false);
  const [category, setCategory] = useState<CategoryKey>("other");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  useEffect(() => {
    if (txn) { setCategory(txn.category); setLabels(txn.labels ?? []); }
    setDraft("");
    setConfirming(false);
    setError(null);
    setSaved(null);
  }, [txn]);

  if (!txn) return null;
  const account = accounts.find((a) => a.id === txn.accountId);
  const fromBank = txn.source === "bank";
  const cats: CategoryKey[] = txn.amount > 0 ? [...incomeKeys, "transfers", "other"] : [...expenseKeys, "transfers"];

  // Labels you've used elsewhere, most used first, as one-tap suggestions.
  const counts = new Map<string, number>();
  for (const t of transactions) for (const l of t.labels ?? []) counts.set(l, (counts.get(l) ?? 0) + 1);
  const suggestions = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l).filter((l) => !labels.includes(l)).slice(0, 6);

  const saveLabels = async (next: string[]) => {
    const prev = labels;
    setLabels(next);
    setError(null);
    try {
      await updateTransaction(txn.id, { labels: next });
    } catch (e) {
      setLabels(prev);
      setError(errorMessage(e));
    }
  };
  const addLabel = (raw: string) => {
    const l = raw.trim().replace(/^#/, "").toLowerCase();
    setDraft("");
    if (!l || labels.includes(l)) return;
    if (!/^[a-z0-9][a-z0-9 _-]{0,23}$/.test(l)) return setError("Labels can use letters, numbers, spaces, - and _ (max 24).");
    if (labels.length >= 5) return setError("Up to 5 labels per transaction.");
    saveLabels([...labels, l]);
  };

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
            const { label, Icon, color } = cat(c);
            const sel = category === c;
            return <Chip key={c} label={label} selected={sel} onPress={() => changeCategory(c)}
              icon={<Icon size={14} color={sel ? colors.onAccent : color} />} />;
          })}
          <Chip label="New" onPress={() => setNewCat(true)} icon={<Plus size={14} color={colors.muted} />} />
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Labels</AppText>
        {labels.length > 0 && (
          <View style={styles.wrap}>
            {labels.map((l) => (
              <Chip key={l} label={`#${l}`} selected onPress={() => saveLabels(labels.filter((x) => x !== l))}
                icon={<X size={13} color={colors.onAccent} />} />
            ))}
          </View>
        )}
        {labels.length < 5 && (
          <Input icon={<Hash size={16} color={colors.muted} />} placeholder="Add a label, e.g. work" value={draft}
            onChangeText={setDraft} onSubmitEditing={() => addLabel(draft)} returnKeyType="done"
            autoCapitalize="none" autoCorrect={false} maxLength={25} blurOnSubmit={false} />
        )}
        {suggestions.length > 0 && labels.length < 5 && (
          <View style={styles.wrap}>
            {suggestions.map((l) => <Chip key={l} label={`#${l}`} onPress={() => addLabel(l)} />)}
          </View>
        )}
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
      <CategorySheet visible={newCat} editing={null} defaultKind={txn.amount > 0 ? "income" : "expense"}
        onClose={() => setNewCat(false)} onCreated={(key) => changeCategory(key)} />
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
