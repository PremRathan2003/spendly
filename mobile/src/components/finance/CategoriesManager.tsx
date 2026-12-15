import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Plus } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { CustomCategory } from "@/data/types";
import { CategoryIcon } from "./CategoryIcon";
import { CategorySheet } from "./CategorySheet";

// Settings section: your own categories (tap to edit) + the built-in ones for reference.
export function CategoriesManager() {
  const { colors } = useTheme();
  const { categories: all, expenseKeys, cat } = useData();
  const categories = all.filter((c) => c.mine !== false); // others' categories from shared wallets aren't editable
  const [sheet, setSheet] = useState<{ open: boolean; editing: CustomCategory | null }>({ open: false, editing: null });
  const builtIn = expenseKeys.filter((k) => !cat(k).custom);

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" style={{ fontSize: 17 }}>Categories</AppText>
          <AppText variant="caption" color="muted">Make your own so the picture matches your life</AppText>
        </View>
        <Button title="New" variant="secondary" onPress={() => setSheet({ open: true, editing: null })}
          icon={<Plus size={16} color={colors.text} />} />
      </View>

      <Card padded={false}>
        {categories.length === 0 ? (
          <AppText color="muted" style={{ padding: spacing.lg }}>
            No categories of your own yet. Try “Gym”, “Pets” or “Gifts”.
          </AppText>
        ) : categories.map((c, i) => (
          <Pressable key={c.key} onPress={() => setSheet({ open: true, editing: c })} accessibilityRole="button"
            style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.row,
              i < categories.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
              (hovered || pressed) && { backgroundColor: colors.surfaceAlt }]}>
            <CategoryIcon category={c.key} />
            <View style={{ flex: 1 }}>
              <AppText variant="subtitle" style={{ fontSize: 15 }}>{c.label}</AppText>
              <AppText variant="caption" color="muted">{c.kind === "income" ? "Income" : "Expense"}</AppText>
            </View>
            <ChevronRight size={18} color={colors.muted} />
          </Pressable>
        ))}
      </Card>

      <View style={styles.builtins}>
        <AppText variant="caption" color="muted">Built in:</AppText>
        {builtIn.map((k) => (
          <View key={k} style={[styles.mini, { backgroundColor: colors.surfaceAlt }]}>
            <View style={[styles.dot, { backgroundColor: cat(k).color }]} />
            <AppText variant="caption" color="muted">{cat(k).label}</AppText>
          </View>
        ))}
      </View>

      <CategorySheet visible={sheet.open} editing={sheet.editing} onClose={() => setSheet({ open: false, editing: null })} />
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  builtins: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  mini: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
