import { StyleSheet, View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { CategoryIcon } from "./CategoryIcon";
import { CATEGORIES } from "@/constants/categories";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Txn } from "@/data/types";
import { relativeDay } from "@/lib/date";
import { formatSigned } from "@/lib/format";

export function TransactionRow({ txn, last, meta = "date" }: { txn: Txn; last?: boolean; meta?: "date" | "account" }) {
  const { colors } = useTheme();
  const { accounts } = useData();
  const sub = meta === "account" ? accounts.find((a) => a.id === txn.accountId)?.name ?? "" : relativeDay(txn.date);

  return (
    <View style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <CategoryIcon category={txn.category} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText variant="subtitle" style={{ fontSize: 15 }} numberOfLines={1}>{txn.description}</AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>{CATEGORIES[txn.category].label} · {sub}</AppText>
      </View>
      <AppText variant="subtitle" numeric color={txn.amount < 0 ? "text" : "success"}>{formatSigned(txn.amount)}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
});
