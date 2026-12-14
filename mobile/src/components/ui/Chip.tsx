import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { AppText } from "./AppText";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

export function Chip({ label, selected, onPress, icon }: {
  label: string; selected?: boolean; onPress?: () => void; icon?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? colors.accent : colors.surfaceAlt, borderColor: selected ? colors.accent : colors.border },
        pressed && { opacity: 0.8 },
      ]}
    >
      {icon}
      <AppText variant="caption" style={{ color: selected ? colors.onAccent : colors.text }}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: "row", alignItems: "center", gap: 6, height: 36, paddingHorizontal: spacing.md, borderRadius: radius.pill, borderWidth: 1 },
});
