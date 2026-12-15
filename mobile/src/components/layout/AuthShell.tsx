import React from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Href, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChartColumn, CircleCheck } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

// Desktop: green brand panel on the left, form on the right.  Phone: just the form.
export function AuthShell({ title, subtitle, children, footer }: {
  title: string; subtitle: string; children: React.ReactNode; footer?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <View style={{ flex: 1, flexDirection: isDesktop ? "row" : "column" }}>
          {isDesktop && <BrandPanel />}
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: spacing.xl }}
          >
            <View style={{ width: "100%", maxWidth: 400, alignSelf: "center", gap: spacing.lg }}>
              {!isDesktop && <Logo />}
              <View style={{ gap: spacing.xs }}>
                <AppText variant="title" style={{ fontSize: 28 }}>{title}</AppText>
                <AppText color="muted">{subtitle}</AppText>
              </View>
              {children}
              {footer}
              <Pressable accessibilityRole="link" onPress={() => router.push("/privacy" as Href)} style={{ alignSelf: "center" }}>
                <AppText variant="caption" color="muted" style={{ textDecorationLine: "underline" }}>Privacy policy</AppText>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Logo({ light }: { light?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
      <View style={[styles.logo, { backgroundColor: colors.accent }]}>
        <ChartColumn size={20} color={colors.onAccent} strokeWidth={2.6} />
      </View>
      <AppText variant="title" style={light ? { color: "#F5F7FA" } : undefined}>Spendly</AppText>
    </View>
  );
}

function BrandPanel() {
  const points = [
    "Connect AIB, Bank of Ireland, Revolut and more",
    "Transactions sorted into categories automatically",
    "Budgets that warn you before you overspend",
    "Read-only access. You stay in control.",
  ];
  return (
    <View style={styles.brand}>
      <Logo light />
      <View style={{ gap: spacing.xl, maxWidth: 440 }}>
        <AppText variant="display" style={{ color: "#F5F7FA", fontSize: 40, lineHeight: 46 }}>
          Know where every euro goes.
        </AppText>
        <View style={{ gap: spacing.md }}>
          {points.map((p) => (
            <View key={p} style={{ flexDirection: "row", gap: spacing.sm, alignItems: "center" }}>
              <CircleCheck size={18} color="#22C55E" />
              <AppText style={{ color: "#C9D4CE" }}>{p}</AppText>
            </View>
          ))}
        </View>
        {/* mini preview card */}
        <View style={styles.preview}>
          <AppText variant="label" style={{ color: "#8FA89A" }}>Total balance</AppText>
          <AppText variant="display" numeric style={{ color: "#F5F7FA", fontSize: 30 }}>€2,340.00</AppText>
          <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6, height: 48, marginTop: spacing.sm }}>
            {[18, 30, 22, 40, 28, 46, 34].map((h, i) => (
              <View key={i} style={{ flex: 1, height: h, borderRadius: 4, backgroundColor: i === 5 ? "#22C55E" : "#1F3A2B" }} />
            ))}
          </View>
        </View>
      </View>
      <AppText variant="caption" style={{ color: "#6E8579" }}>© Spendly · Made in Dublin</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  logo: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  brand: { flex: 1, maxWidth: 620, backgroundColor: "#0C1F15", padding: spacing.xxl * 1.5, justifyContent: "space-between" },
  preview: { backgroundColor: "#11291C", borderRadius: radius.lg, borderWidth: 1, borderColor: "#1F3A2B", padding: spacing.lg, gap: 2 },
});
