import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Href, router, usePathname } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { AppText } from "@/components/ui/AppText";
import { NAV_ITEMS, isActive } from "@/constants/nav";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

export function BottomTabBar() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: Math.max(insets.bottom, spacing.sm),
        },
      ]}
    >
      {NAV_ITEMS.map(({ href, label, Icon }) => {
        const active = isActive(pathname, href);
        const tint = active ? colors.accent : colors.muted;
        return (
          <Pressable
            key={href}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
              if (!active) router.replace(href as Href);
            }}
            style={styles.item}
          >
            <Icon size={22} color={tint} strokeWidth={active ? 2.4 : 2} />
            <AppText variant="caption" style={{ color: tint, fontSize: 11, marginTop: 2 }}>
              {label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", borderTopWidth: 1, paddingTop: spacing.sm },
  item: { flex: 1, alignItems: "center", justifyContent: "center", minHeight: 48 },
});
