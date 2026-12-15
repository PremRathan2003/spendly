import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Sparkles, Wallet } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { ActivityIndicator } from "react-native";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { errorMessage } from "@/lib/api";
import { BANKING_ENABLED } from "@/lib/features";

// First-time screen for a brand-new account with no data yet.
export function Welcome() {
  const { colors } = useTheme();
  const { startWithDemoData, startFresh } = useData();
  const [busy, setBusy] = useState<"demo" | "fresh" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = async (which: "demo" | "fresh") => {
    setBusy(which);
    setError(null);
    try {
      await (which === "demo" ? startWithDemoData() : startFresh());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const options = [
    { key: "demo" as const, Icon: Sparkles, title: "Explore with demo data", text: "7 months of sample transactions, accounts and budgets. You can delete it any time." },
    { key: "fresh" as const, Icon: Wallet, title: "Start fresh", text: "Begin with an empty Wallet account and add your own transactions." },
  ];

  return (
    <View style={{ gap: spacing.lg }}>
      <View style={{ gap: spacing.xs }}>
        <AppText variant="title">Let's get you set up 👋</AppText>
        <AppText color="muted">How would you like to start?{BANKING_ENABLED ? " You'll be able to connect your bank later." : ""}</AppText>
      </View>
      <View style={styles.row}>
        {options.map(({ key, Icon, title, text }) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            disabled={busy !== null}
            onPress={() => run(key)}
            style={({ pressed }) => [{ flexGrow: 1, flexShrink: 1, flexBasis: 260, minWidth: 0 }, pressed && { opacity: 0.85 }]}
          >
            <Card style={{ gap: spacing.md, borderColor: key === "demo" ? colors.accent : colors.border, height: "100%" }}>
              <View style={[styles.icon, { backgroundColor: key === "demo" ? `${colors.accent}22` : colors.surfaceAlt }]}>
                {busy === key ? <ActivityIndicator color={colors.accent} /> : <Icon size={22} color={key === "demo" ? colors.accent : colors.text} />}
              </View>
              <AppText variant="subtitle">{title}</AppText>
              <AppText variant="caption" color="muted" style={{ lineHeight: 19 }}>{text}</AppText>
            </Card>
          </Pressable>
        ))}
      </View>
      {error && <Notice tone="danger" text={error} />}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  icon: { width: 44, height: 44, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
