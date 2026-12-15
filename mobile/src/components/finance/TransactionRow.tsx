import { Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { CategoryIcon } from "./CategoryIcon";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Txn } from "@/data/types";
import { relativeDay } from "@/lib/date";
import { formatSigned } from "@/lib/format";

export function TransactionRow({ txn, last, meta = "date", onPress }: { txn: Txn; last?: boolean; meta?: "date" | "account"; onPress?: (t: Txn) => void }) {
  const { colors } = useTheme();
  const { accounts, cat } = useData();
  const by = txn.author ? ` · by ${txn.author}` : "";
  const tags = txn.labels?.length ? ` · ${txn.labels.map((l) => `#${l}`).join(" ")}` : "";
  const sub = meta === "account" ? accounts.find((a) => a.id === txn.accountId)?.name ?? "" : relativeDay(txn.date);

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${txn.description}, ${formatSigned(txn.amount)}`}
      disabled={!onPress}
      onPress={() => onPress?.(txn)}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.row,
        !last && { borderBottomWidth: 1, borderBottomColor: colors.border },
        (pressed || hovered) && onPress ? { backgroundColor: colors.surfaceAlt } : null,
      ]}
    >
      <CategoryIcon category={txn.category} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="subtitle" style={{ fontSize: 15 }} numberOfLines={1}>{txn.description}</AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>{cat(txn.category).label} · {sub}{by}{tags}</AppText>
      </View>
      <AppText variant="subtitle" numeric color={txn.amount < 0 ? "text" : "success"}>{formatSigned(txn.amount)}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
