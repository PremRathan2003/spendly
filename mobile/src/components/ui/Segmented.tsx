import { Pressable, View } from "react-native";
import { AppText } from "./AppText";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

// iOS-style segmented control: one pill, the selected option raised.
export function Segmented<K extends string>({ options, value, onChange, stretch }: {
  options: { key: K; label: string }[]; value: K; onChange: (k: K) => void; stretch?: boolean;
}) {
  const { colors, isDark } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{
      flexDirection: "row", alignSelf: stretch ? "stretch" : "flex-start", padding: 4, gap: 2,
      borderRadius: 999, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border,
    }}>
      {options.map((o) => {
        const sel = o.key === value;
        return (
          <Pressable key={o.key} accessibilityRole="tab" accessibilityState={{ selected: sel }} onPress={() => onChange(o.key)}
            style={{
              flex: stretch ? 1 : undefined, height: 34, paddingHorizontal: spacing.md, borderRadius: 999,
              alignItems: "center", justifyContent: "center",
              backgroundColor: sel ? (isDark ? colors.bg : colors.surface) : "transparent",
              borderWidth: sel ? 1 : 0, borderColor: colors.border,
            }}>
            <AppText variant="caption" numberOfLines={1}
              style={{ fontWeight: sel ? "600" : "400", color: sel ? colors.text : colors.muted }}>{o.label}</AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
