import React from "react";
import { StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { Card } from "./Card";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

export function EmptyState({ icon, title, text, action }: {
  icon: React.ReactNode; title: string; text: string; action?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.card}>
      <View style={[styles.bubble, { backgroundColor: colors.surfaceAlt }]}>{icon}</View>
      <AppText variant="subtitle" style={{ textAlign: "center" }}>{title}</AppText>
      <AppText color="muted" style={{ textAlign: "center", maxWidth: 360 }}>{text}</AppText>
      {action}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.xxl },
  bubble: { width: 56, height: 56, borderRadius: radius.lg, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
});
