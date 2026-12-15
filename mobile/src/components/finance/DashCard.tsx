import React from "react";
import { Pressable, View } from "react-native";
import { Href, router } from "expo-router";
import { ChevronRight } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

// A roomy dashboard section: title, optional "See all", then content.
export function DashCard({ title, hint, more, children, full }: {
  title: string; hint?: string; more?: string; children: React.ReactNode; full?: boolean;
}) {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  return (
    <Card style={{
      flexGrow: 1, flexShrink: 1, flexBasis: full ? "100%" : 440, minWidth: 0,
      padding: isDesktop ? spacing.xl : spacing.lg, gap: spacing.lg,
    }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" style={{ fontSize: 17 }}>{title}</AppText>
          {hint && <AppText variant="caption" color="muted" style={{ marginTop: 2 }}>{hint}</AppText>}
        </View>
        {more && (
          <Pressable accessibilityRole="link" onPress={() => router.push(more as Href)} hitSlop={10}
            style={({ hovered }: { hovered?: boolean }) => [{
              flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 4, paddingHorizontal: 8,
              borderRadius: 999, backgroundColor: hovered ? colors.surfaceAlt : "transparent",
            }]}>
            <AppText variant="caption" color="muted">See all</AppText>
            <ChevronRight size={14} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {children}
    </Card>
  );
}

/** "▼ 12% vs last period" — colour depends on whether up is good. */
export function Delta({ value, upIsGood, short }: { value: number | null; upIsGood: boolean; short?: boolean }) {
  if (value === null) return <AppText variant="caption" color="muted">{short ? "—" : "Nothing to compare yet"}</AppText>;
  const up = value >= 0;
  const flat = Math.abs(value) < 0.005;
  return (
    <AppText variant="caption" color={flat ? "muted" : up === upIsGood ? "success" : "danger"} numberOfLines={1}>
      {up ? "▲" : "▼"} {Math.abs(Math.round(value * 100))}%{short ? "" : " vs last period"}
    </AppText>
  );
}
