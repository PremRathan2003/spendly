import { useState } from "react";
import { Pressable, View } from "react-native";
import { ChevronRight, Download, LogOut, Palette, Shield } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { radius, spacing } from "@/constants/theme";
import { useAuth, useDisplayName } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";

export default function More() {
  const { colors } = useTheme();
  const { user, signOut } = useAuth();
  const name = useDisplayName();
  const [signingOut, setSigningOut] = useState(false);

  const rows = [
    { Icon: Palette, label: "Appearance", right: <ThemeToggle /> },
    { Icon: Shield, label: "Privacy & bank consent", onPress: () => {} },
    { Icon: Download, label: "Export my data", onPress: () => {} },
    {
      Icon: LogOut, label: signingOut ? "Signing out…" : "Sign out", danger: true,
      onPress: async () => { setSigningOut(true); await signOut(); },
    },
  ];

  return (
    <Screen title="More" subtitle="Settings and account">
      <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
          <AppText variant="title" style={{ color: colors.onAccent }}>{name.charAt(0).toUpperCase()}</AppText>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="subtitle">{name}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>{user?.email}</AppText>
        </View>
      </Card>

      <Card padded={false}>
        {rows.map(({ Icon, label, right, danger, onPress }, i) => (
          <Pressable
            key={label}
            disabled={!onPress}
            onPress={onPress}
            accessibilityRole={onPress ? "button" : undefined}
            style={({ pressed }) => ({
              flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 56,
              paddingHorizontal: spacing.lg,
              backgroundColor: pressed ? colors.surfaceAlt : "transparent",
              borderBottomWidth: i < rows.length - 1 ? 1 : 0, borderBottomColor: colors.border,
              borderTopLeftRadius: i === 0 ? radius.lg : 0, borderTopRightRadius: i === 0 ? radius.lg : 0,
              borderBottomLeftRadius: i === rows.length - 1 ? radius.lg : 0, borderBottomRightRadius: i === rows.length - 1 ? radius.lg : 0,
            })}
          >
            <Icon size={20} color={danger ? colors.danger : colors.muted} />
            <AppText variant="subtitle" style={{ flex: 1, fontSize: 15 }} color={danger ? "danger" : "text"}>{label}</AppText>
            {right ?? (!danger && <ChevronRight size={18} color={colors.muted} />)}
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}
