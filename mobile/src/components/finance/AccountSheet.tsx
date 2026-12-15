import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Trash2 } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { ACCOUNT_COLORS, ACCOUNT_TYPES } from "@/constants/accountTypes";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Account } from "@/data/types";
import { SharingSection } from "./SharingSection";
import { errorMessage } from "@/lib/api";

// Add a wallet (cash, savings, card…) or edit one. Bank accounts can be renamed/recoloured, not deleted.
export function AccountSheet({ visible, editing, onClose }: { visible: boolean; editing: Account | null; onClose: () => void }) {
  const { colors } = useTheme();
  const { createAccount, updateAccount, removeAccount } = useData();
  const [name, setName] = useState("");
  const [type, setType] = useState<string>("Cash");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [opening, setOpening] = useState("");
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setName(editing?.name ?? "");
    setType(editing?.type ?? "Cash");
    setColor(editing?.color ?? ACCOUNT_COLORS[0]);
    setOpening("");
    setConfirming(false);
    setError(null);
  }, [visible, editing]);

  const openingValue = opening.trim() ? parseFloat(opening.replace(",", ".")) : 0;
  const valid = name.trim().length > 0 && !Number.isNaN(openingValue);
  const fromBank = editing?.source === "bank";
  const isMember = editing?.role === "member";

  const save = async () => {
    if (!valid) return;
    setBusy("save");
    setError(null);
    try {
      if (editing) await updateAccount(editing.id, { name: name.trim(), type, color });
      else await createAccount({ name: name.trim(), type, color, openingBalance: Math.round(openingValue * 100) / 100 });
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
      await removeAccount(editing.id);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={isMember ? editing!.name : editing ? "Edit account" : "New account"}>
      {isMember ? (
        <>
          <AppText color="muted">This is a shared wallet someone else owns. You can add and edit its transactions; only the owner can rename or delete it.</AppText>
          <SharingSection account={editing!} onLeft={onClose} />
        </>
      ) : (<>
      <Input label="Name" placeholder="e.g. Cash wallet, Savings pot" value={name} onChangeText={setName} maxLength={80} autoFocus={!editing} />

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Type</AppText>
        <View style={styles.wrap}>
          {ACCOUNT_TYPES.map((t) => {
            const sel = type === t.key;
            return <Chip key={t.key} label={t.label} selected={sel} onPress={() => setType(t.key)}
              icon={<t.Icon size={14} color={sel ? colors.onAccent : colors.muted} />} />;
          })}
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        <AppText variant="caption" color="muted">Colour</AppText>
        <View style={styles.wrap}>
          {ACCOUNT_COLORS.map((c) => (
            <Pressable key={c} onPress={() => setColor(c)} accessibilityRole="radio" accessibilityState={{ selected: color === c }}
              accessibilityLabel={`Colour ${c}`}
              style={[styles.swatch, { backgroundColor: c, borderColor: color === c ? colors.text : "transparent" }]}>
              {color === c && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
            </Pressable>
          ))}
        </View>
      </View>

      {!editing && (
        <Input label="Current balance (optional)" prefix="€" placeholder="0.00" keyboardType="numbers-and-punctuation"
          value={opening} onChangeText={setOpening} />
      )}

      {error && <Notice tone="danger" text={error} />}
      <Button title={editing ? "Save changes" : "Add account"} onPress={save} disabled={!valid} loading={busy === "save"} fullWidth />

      {editing && !fromBank && <SharingSection account={editing} onLeft={onClose} />}

      {editing && (fromBank ? (
        <AppText variant="caption" color="muted">This account comes from your bank. To remove it, disconnect the bank on this page.</AppText>
      ) : (
        <Button title={confirming ? "Tap again: delete account and its transactions" : "Delete account"}
          variant={confirming ? "danger" : "ghost"} loading={busy === "delete"} fullWidth onPress={remove}
          icon={<Trash2 size={16} color={confirming ? "#FFFFFF" : colors.danger} />} />
      ))}
      </>)}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  swatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
