import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from "react-native";
import * as Haptics from "expo-haptics";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { AppText } from "./AppText";

type Props = {
  title: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
};

export function Button({ title, onPress, variant = "primary", icon, disabled, loading, fullWidth }: Props) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);

  const bg = {
    primary: colors.accent,
    secondary: colors.surfaceAlt,
    ghost: "transparent",
    danger: colors.danger,
  }[variant];
  const fg = variant === "primary" ? colors.onAccent : variant === "danger" ? "#FFFFFF" : colors.text;

  const handlePress = () => {
    if (Platform.OS !== "web") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    onPress?.();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled || loading}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      onPress={handlePress}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, opacity: disabled ? 0.45 : hovered ? 0.88 : 1 },
        variant === "secondary" && { borderWidth: 1, borderColor: colors.border },
        pressed && { transform: [{ scale: 0.97 }] },
        fullWidth && { alignSelf: "stretch" },
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={fg} /> : icon ? <View>{icon}</View> : null}
      <AppText variant="subtitle" style={{ color: fg, fontSize: 15 }}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48, // comfortable tap size
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
});
