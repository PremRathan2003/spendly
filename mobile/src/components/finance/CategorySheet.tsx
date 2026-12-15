import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/constants/categories";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CustomCategory } from "@/data/types";
import { errorMessage } from "@/lib/api";

// Create or edit one of your own categories: name, icon, colour (and expense/income when new).
export function CategorySheet({ visible, editing, defaultKind = "expense", onClose, onCreated }: {
  visible: boolean; editing: CustomCategory | null; defaultKind?: "expense" | "income";
  onClose: () => void; onCreated?: (key: string) => void;
}) {
  const { colors } = useTheme();
  const { createCategory, updateCategory, deleteCategory } = useData();
  const [label, setLabel] = useState("");
  const [icon, setIcon] = useState("tag");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);
  const [kind, setKind] = useState<"expense" | "income">(defaultKind);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setLabel(editing?.label ?? "");
    setIcon(editing?.icon ?? "tag");
    setColor(editing?.color ?? CATEGORY_COLORS[0]);
    setKind(editing?.kind ?? defaultKind);
    setConfirming(false);
    setError(null);
  }, [visible, editing, defaultKind]);

  const valid = label.trim().length > 0;
  const Preview = CATEGORY_ICONS[icon];

  const save = async () => {
    if (!valid) return;
    setBusy("save");
    setError(null);
    try {
      if (editing) await updateCategory(editing.key, { label: label.trim(), icon, color });
      else onCreated?.((await createCategory({ label: label.trim(), icon, color, kind })).key);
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
      await deleteCategory(editing.key);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={editing ? "Edit category" : "New category"}>
      <View style={styles.preview}>
        <View style={[styles.big, { backgroundColor: `${color}26` }]}><Preview size={26} color={color} /></View>
        <View style={{ flex: 1 }}>
          <Input placeholder="Name, e.g. Gym, Pets, Gifts" value={label} onChangeText={setLabel} maxLength={30} autoFocus={!editing} />
        </View>
      </View>

      {!editing && (
        <View style={styles.wrap}>
          <Chip label="Expense" selected={kind === "expense"} onPress={() => setKind("expense")} />
          <Chip label="Income" selected={kind === "income"} onPress={() => setKind("income")} />
        </View>
      )}

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Icon</AppText>
        <View style={styles.wrap}>
          {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => {
            const sel = icon === name;
            return (
              <Pressable key={name} onPress={() => setIcon(name)} accessibilityRole="radio" accessibilityLabel={name}
                accessibilityState={{ selected: sel }}
                style={[styles.iconCell, { borderColor: sel ? color : colors.border, backgroundColor: sel ? `${color}26` : colors.surfaceAlt }]}>
                <Icon size={18} color={sel ? color : colors.muted} />
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Colour</AppText>
        <View style={styles.wrap}>
          {CATEGORY_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} accessibilityRole="radio" accessibilityState={{ selected: color === c }}
              style={[styles.swatch, { backgroundColor: c, borderColor: color === c ? colors.text : "transparent" }]}>
              {color === c && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>
          ))}
        </View>
      </View>

      {error && <Notice tone="danger" text={error} />}
      <Button title={editing ? "Save changes" : "Create category"} onPress={save} disabled={!valid} loading={busy === "save"} fullWidth />
      {editing && (
        <Button title={confirming ? "Tap again: its transactions move to Other" : "Delete category"} variant={confirming ? "danger" : "ghost"}
          loading={busy === "delete"} fullWidth onPress={remove}
          icon={<Trash2 size={16} color={confirming ? "#FFFFFF" : colors.danger} />} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  preview: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  big: { width: 52, height: 52, borderRadius: radius.lg, alignItems: "center", justifyContent: "center" },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  iconCell: { width: 42, height: 42, borderRadius: radius.md, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
