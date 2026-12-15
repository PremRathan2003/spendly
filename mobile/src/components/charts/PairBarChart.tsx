import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/context/ThemeContext";

// Income (green) and spending (red) side by side for each week or month.
export function PairBarChart({ data, height = 130 }: {
  data: { label: string; income: number; expenses: number }[]; height?: number;
}) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.flatMap((d) => [d.income, d.expenses]));
  const bar = (v: number, c: string) => (
    <View style={{ flex: 1, maxWidth: 16, height: Math.max(3, (v / max) * height), backgroundColor: v > 0 ? c : colors.surfaceAlt, borderRadius: 4 }} />
  );
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height, gap: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        {data.map((d, i) => (
          <View key={i} style={{ flex: 1, flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 3 }}>
            {bar(d.income, colors.success)}
            {bar(d.expenses, colors.danger)}
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
        {data.map((d, i) => (
          <AppText key={i} variant="caption" color="muted" numberOfLines={1} style={{ flex: 1, textAlign: "center", fontSize: 11 }}>{d.label}</AppText>
        ))}
      </View>
    </View>
  );
}
