import { useEffect, useState } from "react";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { Camera, ImageUp, ScanLine } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { errorMessage } from "@/lib/api";
import { Sheet } from "@/components/ui/Sheet";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CategoryKey } from "@/data/types";
import { fromISO, todayISO } from "@/lib/date";
import { pickReceiptImage } from "@/lib/receipt";
import { addDays } from "@/lib/period";

const dayFmt = new Intl.DateTimeFormat("en-IE", { weekday: "short", day: "numeric", month: "short" });

export function AddTransactionSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { accounts: allAccounts, addTransaction, cat, expenseKeys, incomeKeys, scanReceipt } = useData();
  const [date, setDate] = useState(todayISO());
  const [scanning, setScanning] = useState(false);
  const [scanned, setScanned] = useState<string | null>(null);
  const [labels, setLabels] = useState("");
  // Bank accounts are kept in sync with the bank itself, so manual entries go into manual accounts only.
  const accounts = allAccounts.filter((a) => a.source !== "bank");
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<CategoryKey>("groceries");
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if ((!accountId || !accounts.some((a) => a.id === accountId)) && accounts[0]) setAccountId(accounts[0].id);
  }, [accounts, accountId]);

  const value = parseFloat(amount.replace(",", "."));
  const valid = !Number.isNaN(value) && value > 0 && description.trim().length > 0 && !!accountId;
  const cats: CategoryKey[] = kind === "expense" ? expenseKeys : [...incomeKeys, "transfers", "other"];

  const switchKind = (k: "expense" | "income") => {
    setKind(k);
    setCategory(k === "expense" ? "groceries" : "income");
  };

  const scan = async (source: "camera" | "library") => {
    setError(null);
    setScanned(null);
    try {
      const img = await pickReceiptImage(source);
      if (!img) return;
      setScanning(true);
      const r = await scanReceipt(img);
      setKind("expense");
      setAmount(r.amount.toFixed(2));
      setDescription(r.merchant);
      setCategory(r.category);
      if (r.date) setDate(r.date);
      setScanned(r.currency !== "EUR"
        ? `Read from your receipt. Note: it's in ${r.currency}; enter the euro amount if it differs.`
        : "Filled in from your receipt. Check it, then save.");
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setScanning(false);
    }
  };

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await addTransaction({
        date,
        description: description.trim(),
        amount: kind === "expense" ? -value : value,
        category,
        accountId,
        labels: labels.split(",").map((l) => l.trim().replace(/^#/, "").toLowerCase()).filter(Boolean).slice(0, 5),
      });
      setLabels("");
      setDate(todayISO());
      setScanned(null);
      if (Platform.OS !== "web") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      setAmount("");
      setDescription("");
      switchKind("expense");
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Add transaction">
      <View style={[styles.scan, { borderColor: colors.border, backgroundColor: colors.surfaceAlt }]}>
        {scanning ? (
          <View style={[styles.row, { alignItems: "center", paddingVertical: spacing.sm }]}>
            <ActivityIndicator color={colors.accent} />
            <AppText color="muted">Reading your receipt…</AppText>
          </View>
        ) : (
          <>
            <View style={[styles.row, { alignItems: "center" }]}>
              <ScanLine size={18} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <AppText variant="subtitle" style={{ fontSize: 15 }}>Scan a receipt</AppText>
                <AppText variant="caption" color="muted">Amount, date, shop and category fill themselves in.</AppText>
              </View>
            </View>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Button title="Take photo" variant="secondary" fullWidth onPress={() => scan("camera")}
                  icon={<Camera size={16} color={colors.text} />} />
              </View>
              <View style={{ flex: 1 }}>
                <Button title="Upload" variant="secondary" fullWidth onPress={() => scan("library")}
                  icon={<ImageUp size={16} color={colors.text} />} />
              </View>
            </View>
          </>
        )}
      </View>
      {scanned && <Notice tone="success" text={scanned} />}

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
            const { label, Icon, color } = cat(c);
            const sel = category === c;
            return (
              <Chip key={c} label={label} selected={sel} onPress={() => setCategory(c)}
                icon={<Icon size={14} color={sel ? colors.onAccent : color} />} />
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Date</AppText>
        <View style={styles.wrap}>
          <Chip label="Today" selected={date === todayISO()} onPress={() => setDate(todayISO())} />
          <Chip label="Yesterday" selected={date === addDays(todayISO(), -1)} onPress={() => setDate(addDays(todayISO(), -1))} />
          {date !== todayISO() && date !== addDays(todayISO(), -1) && <Chip label={dayFmt.format(fromISO(date))} selected onPress={() => {}} />}
        </View>
      </View>

      <Input label="Labels (optional)" placeholder="e.g. work, spain trip" value={labels} onChangeText={setLabels}
        autoCapitalize="none" autoCorrect={false} />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Account</AppText>
        {accounts.length === 0 ? (
          <AppText variant="caption" color="muted">
            You only have bank-synced accounts, which update from your bank automatically. Create a manual account
            (e.g. Cash) on the Accounts screen to record transactions by hand.
          </AppText>
        ) : (
          <View style={styles.wrap}>
            {accounts.map((a) => (
              <Chip key={a.id} label={a.name} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
            ))}
          </View>
        )}
      </View>

      {error && <Notice tone="danger" text={error} />}
      <Button title={kind === "expense" ? "Save expense" : "Save income"} onPress={save} disabled={!valid} loading={saving} fullWidth />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  scan: { gap: spacing.md, padding: spacing.md, borderRadius: 16, borderWidth: 1, borderStyle: "dashed" },
});
