import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORIES, EXPENSE_CATEGORIES } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Budget, CategoryKey } from "@/data/types";
import { errorMessage } from "@/lib/api";

// New budget (editing = null) or edit an existing one.
export function BudgetSheet({ visible, editing, onClose }: { visible: boolean; editing: Budget | null; onClose: () => void }) {
  const { colors } = useTheme();
  const { budgets, setBudget, deleteBudget } = useData();
  const available = EXPENSE_CATEGORIES.filter((c) => c !== "rent" && c !== "other" && !budgets.some((b) => b.category === c));
  const [category, setCategory] = useState<CategoryKey | null>(null);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setCategory(editing?.category ?? available[0] ?? null);
    setAmount(editing ? String(editing.limit) : "");
    setConfirming(false);
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, editing]);

  const value = parseFloat(amount.replace(",", "."));
  const valid = !!category && !Number.isNaN(value) && value > 0;

  const save = async () => {
    if (!valid || !category) return;
    setBusy("save");
    setError(null);
    try {
      await setBudget(category, Math.round(value * 100) / 100);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    if (!editing) return;
    if (!confirming) return setConfirming(true);
    setBusy("delete");
    try {
      await deleteBudget(editing.category);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={editing ? `${CATEGORIES[editing.category].label} budget` : "New budget"}>
      {!editing && (
        <View style={{ gap: spacing.sm }}>
          <AppText variant="caption" color="muted">Category</AppText>
          {available.length === 0 ? (
            <AppText color="muted">Every category already has a budget. Tap one on the Budgets screen to change it.</AppText>
          ) : (
            <View style={styles.wrap}>
              {available.map((c) => {
                const { label, Icon, color } = CATEGORIES[c];
                const sel = category === c;
                return <Chip key={c} label={label} selected={sel} onPress={() => setCategory(c)}
                  icon={<Icon size={14} color={sel ? colors.onAccent : color} />} />;
              })}
            </View>
          )}
        </View>
      )}

      <Input label="Monthly limit" prefix="€" large placeholder="0" keyboardType="decimal-pad"
        value={amount} onChangeText={setAmount} returnKeyType="done" onSubmitEditing={save} />
      <AppText variant="caption" color="muted">You'll see it turn amber at 75% and red once you go over.</AppText>

      {error && <Notice tone="danger" text={error} />}
      <Button title={editing ? "Save changes" : "Create budget"} onPress={save} disabled={!valid} loading={busy === "save"} fullWidth />
      {editing && (
        <Button title={confirming ? "Tap again to remove this budget" : "Remove budget"} variant={confirming ? "danger" : "ghost"}
          loading={busy === "delete"} fullWidth onPress={remove}
          icon={<Trash2 size={16} color={confirming ? "#FFFFFF" : colors.danger} />} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({ wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm } });
