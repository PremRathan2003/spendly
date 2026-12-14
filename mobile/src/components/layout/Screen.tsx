import React from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/ui/AppText";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useData } from "@/context/DataContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

type Props = {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode; // buttons shown at the top right
  children: React.ReactNode;
};

// Every tab screen uses this: same header, spacing and max width everywhere.
export function Screen({ title, subtitle, right, children }: Props) {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  const { refresh, refreshing } = useData();

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.accent} />}
      >
        <View
          style={[
            styles.container,
            { maxWidth: isDesktop ? 1080 : 720, padding: isDesktop ? spacing.xxl : spacing.lg },
          ]}
        >
          {(title || right) && (
            <View style={styles.header}>
              <View style={{ flex: 1 }}>
                {subtitle ? <AppText variant="caption" color="muted">{subtitle}</AppText> : null}
                {title ? (
                  <AppText variant="title" style={isDesktop ? { fontSize: 28 } : undefined}>{title}</AppText>
                ) : null}
              </View>
              {right}
            </View>
          )}
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", alignSelf: "center", gap: spacing.lg },
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md },
});
