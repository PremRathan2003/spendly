import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { ACCOUNT_COLORS } from "@/constants/accountTypes";
import { CATEGORIES, EXPENSE_CATEGORIES } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CategoryKey, Plan } from "@/data/types";
import { errorMessage } from "@/lib/api";
import { fromISO, toISO, todayISO } from "@/lib/date";
import { addDays } from "@/lib/period";

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s) && toISO(fromISO(s)) === s;

function presets() {
  const today = todayISO();
  const d = fromISO(today);
  const toSat = (6 - d.getDay() + 7) % 7; // days until Saturday (0 if today)
  const endOfMonth = toISO(new Date(d.getFullYear(), d.getMonth() + 1, 0));
  return [
    { label: "This weekend", start: addDays(today, toSat), end: addDays(today, toSat + 1) },
    { label: "Next 7 days", start: today, end: addDays(today, 6) },
    { label: "Next 14 days", start: today, end: addDays(today, 13) },
    { label: "Rest of month", start: today, end: endOfMonth },
  ];
}

// New plan (editing = null) or edit one: name, amount, dates and (optionally) which categories count.
export function PlanSheet({ visible, editing, onClose }: { visible: boolean; editing: Plan | null; onClose: () => void }) {
  const { colors } = useTheme();
  const { savePlan, deletePlan } = useData();
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [cats, setCats] = useState<CategoryKey[]>([]);
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    const p = presets()[1];
    setName(editing?.name ?? "");
    setAmount(editing ? String(editing.amount) : "");
    setStart(editing?.start ?? p.start);
    setEnd(editing?.end ?? p.end);
    setCats(editing?.categories ?? []);
    setColor(editing?.color ?? ACCOUNT_COLORS[1]);
    setConfirming(false);
    setError(null);
  }, [visible, editing]);

  const value = parseFloat(amount.replace(",", "."));
  const datesOk = isDate(start) && isDate(end) && end >= start;
  const valid = name.trim().length > 0 && !Number.isNaN(value) && value > 0 && datesOk;
  const toggleCat = (c: CategoryKey) => setCats((prev) => (prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]));

  const save = async () => {
    if (!valid) return;
    setBusy("save");
    setError(null);
    try {
      await savePlan({ name: name.trim(), amount: Math.round(value * 100) / 100, start, end, categories: cats, color }, editing?.id);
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
      await deletePlan(editing.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={editing ? "Edit plan" : "New plan"}>
      <Input label="What's it for?" placeholder="e.g. Spain trip, Christmas, Birthday" value={name} onChangeText={setName} maxLength={80} />
      <Input label="Amount to spend" prefix="€" large placeholder="0" keyboardType="decimal-pad" value={amount} onChangeText={setAmount} />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">When</AppText>
        <View style={styles.wrap}>
          {presets().map((p) => (
            <Chip key={p.label} label={p.label} selected={start === p.start && end === p.end}
              onPress={() => { setStart(p.start); setEnd(p.end); }} />
          ))}
        </View>
        <View style={styles.dates}>
          <View style={{ flex: 1 }}><Input label="From" placeholder="YYYY-MM-DD" value={start} onChangeText={setStart} autoCorrect={false} maxLength={10} /></View>
          <View style={{ flex: 1 }}><Input label="To" placeholder="YYYY-MM-DD" value={end} onChangeText={setEnd} autoCorrect={false} maxLength={10} /></View>
        </View>
        {!datesOk && (start || end) ? <AppText variant="caption" color="danger">Use dates like 2027-01-20, with "To" on or after "From".</AppText> : null}
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Counts spending in {cats.length ? "these categories" : "all categories"}</AppText>
        <View style={styles.wrap}>
          {EXPENSE_CATEGORIES.map((c) => {
            const { label, Icon, color: cc } = CATEGORIES[c];
            const sel = cats.includes(c);
            return <Chip key={c} label={label} selected={sel} onPress={() => toggleCat(c)}
              icon={<Icon size={14} color={sel ? colors.onAccent : cc} />} />;
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Colour</AppText>
        <View style={styles.wrap}>
          {ACCOUNT_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} accessibilityRole="radio" accessibilityState={{ selected: color === c }}
              style={[styles.swatch, { backgroundColor: c, borderColor: color === c ? colors.text : "transparent" }]}>
              {color === c && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>
          ))}
        </View>
      </View>

      {error && <Notice tone="danger" text={error} />}
      <Button title={editing ? "Save changes" : "Create plan"} onPress={save} disabled={!valid} loading={busy === "save"} fullWidth />
      {editing && (
        <Button title={confirming ? "Tap again to delete this plan" : "Delete plan"} variant={confirming ? "danger" : "ghost"}
          loading={busy === "delete"} fullWidth onPress={remove}
          icon={<Trash2 size={16} color={confirming ? "#FFFFFF" : colors.danger} />} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  dates: { flexDirection: "row", gap: spacing.md },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
