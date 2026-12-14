import { useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORIES, EXPENSE_CATEGORIES } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CategoryKey } from "@/data/types";
import { todayISO } from "@/lib/date";

export function AddTransactionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { accounts, addTransaction } = useData();
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CategoryKey>("groceries");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");

  const value = parseFloat(amount.replace(",", "."));
  const valid = !Number.isNaN(value) && value > 0 && description.trim().length > 0 && !!accountId;
  const cats: CategoryKey[] = kind === "expense" ? EXPENSE_CATEGORIES : ["income", "other"];

  const switchKind = (k: "expense" | "income") => {
    setKind(k);
    setCategory(k === "expense" ? "groceries" : "income");
  };

  const save = () => {
    if (!valid) return;
    addTransaction({
      date: todayISO(),
      description: description.trim(),
      amount: kind === "expense" ? -value : value,
      category,
      accountId,
    });
    if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setAmount("");
    setDescription("");
    switchKind("expense");
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Add transaction">
      <View style={styles.row}>
        <Chip label="Expense" selected={kind === "expense"} onPress={() => switchKind("expense")} />
        <Chip label="Income" selected={kind === "income"} onPress={() => switchKind("income")} />
      </View>

      <Input label="Amount" prefix="€" large placeholder="0.00" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />
      <Input
        label="Description"
        placeholder={kind === "expense" ? "e.g. Tesco" : "e.g. Salary"}
        value={description}
        onChangeText={setDescription}
        returnKeyType="done"
        onSubmitEditing={save}
      />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Category</AppText>
        <View style={styles.wrap}>
          {cats.map((c) => {
            const { label, Icon, color } = CATEGORIES[c];
            const sel = category === c;
            return (
              <Chip key={c} label={label} selected={sel} onPress={() => setCategory(c)}
                icon={<Icon size={14} color={sel ? colors.onAccent : color} />} />
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Account</AppText>
        <View style={styles.wrap}>
          {accounts.map((a) => (
            <Chip key={a.id} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
          ))}
        </View>
      </View>

      <Button title={kind === "expense" ? "Save expense" : "Save income"} onPress={save} disabled={!valid} fullWidth />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
});
