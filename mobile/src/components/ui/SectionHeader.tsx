import { Pressable, View } from "react-native";
import { AppText } from "./AppText";
import { spacing } from "@/constants/theme";

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md }}>
      <AppText variant="subtitle">{title}</AppText>
      {action ? (
        <Pressable accessibilityRole="link" onPress={onAction} hitSlop={10}>
          <AppText variant="caption" color="accent">{action}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
