import { View } from "react-native";
import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react-native";
import { AppText } from "./AppText";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

export function Notice({ tone, text }: { tone: "danger" | "success" | "warning"; text: string }) {
  const { colors } = useTheme();
  const color = colors[tone];
  const Icon = tone === "danger" ? CircleAlert : tone === "success" ? CircleCheck : TriangleAlert;
  return (
    <View
      accessibilityRole="alert"
      style={{
        flexDirection: "row", gap: spacing.sm, alignItems: "flex-start",
        padding: spacing.md, borderRadius: radius.md, borderWidth: 1,
        borderColor: `${color}55`, backgroundColor: `${color}18`,
      }}
    >
      <Icon size={18} color={color} style={{ marginTop: 1 }} />
      <AppText variant="caption" style={{ flex: 1, color: colors.text, lineHeight: 19 }}>{text}</AppText>
    </View>
  );
}
