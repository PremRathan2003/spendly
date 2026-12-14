import { View } from "react-native";
import { AppText } from "@/components/ui/AppText";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { formatEURWhole } from "@/lib/format";

export function BarChart({ data, height = 140 }: { data: { label: string; value: number }[]; height?: number }) {
  const { colors } = useTheme();
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: spacing.sm }}>
      {data.map((d, i) => {
        const current = i === data.length - 1;
        return (
          <View key={`${d.label}-${i}`} style={{ flex: 1, alignItems: "center", gap: 6 }}>
            <AppText variant="caption" color="muted" numeric style={{ fontSize: 11 }}>{formatEURWhole(d.value)}</AppText>
            <View
              style={{
                width: "100%", maxWidth: 44,
                height: Math.max(4, (d.value / max) * height),
                borderRadius: radius.sm,
                backgroundColor: current ? colors.accent : colors.surfaceAlt,
                borderWidth: current ? 0 : 1, borderColor: colors.border,
              }}
            />
            <AppText variant="caption" color={current ? "text" : "muted"}>{d.label}</AppText>
          </View>
        );
      })}
    </View>
  );
}
