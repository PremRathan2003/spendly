import { View } from "react-native";
import { Download, LogOut, Palette, Shield } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

export default function More() {
  const { colors } = useTheme();
  const rows = [
    { Icon: Palette, label: "Appearance", right: <ThemeToggle /> },
    { Icon: Shield, label: "Privacy & bank consent" },
    { Icon: Download, label: "Export my data" },
    { Icon: LogOut, label: "Sign out", danger: true },
  ];
  return (
    <Screen title="More" subtitle="Settings and account">
      <Card padded={false}>
        {rows.map(({ Icon, label, right, danger }, i) => (
          <View
            key={label}
            style={{
              flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56,
              paddingHorizontal: spacing.lg,
              borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: colors.border,
            }}
          >
            <Icon size={20} color={danger ? colors.danger : colors.muted} />
            <AppText variant="subtitle" style={{ flex: 1, fontSize: 15 }} color={danger ? "danger" : "text"}>{label}</AppText>
            {right}
          </View>
        ))}
      </Card>
    </Screen>
  );
}
