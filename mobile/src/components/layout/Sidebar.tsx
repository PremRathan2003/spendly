import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Href, router, usePathname } from "expo-router";
import { ChartColumn, Plus } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NAV_ITEMS, isActive } from "@/constants/nav";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useAuth, useDisplayName } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { formatEUR } from "@/lib/format";

export function Sidebar() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const { user } = useAuth();
  const name = useDisplayName();

  return (
    <View style={[styles.sidebar, { backgroundColor: colors.surface, borderRightColor: colors.border }]}>
      {/* Logo */}
      <View style={styles.logoRow}>
        <View style={[styles.logo, { backgroundColor: colors.accent }]}>
          <ChartColumn size={18} color={colors.onAccent} strokeWidth={2.6} />
        </View>
        <AppText variant="title">Spendly</AppText>
      </View>

      {/* Navigation */}
      <AppText variant="label" color="muted" style={styles.section}>Menu</AppText>
      <View style={{ gap: 2 }}>
        {NAV_ITEMS.map((item) => (
          <SidebarItem key={item.href} {...item} active={isActive(pathname, item.href)} />
        ))}
      </View>

      <SidebarAccounts />

      <View style={{ flex: 1 }} />

      {/* Footer: theme + profile */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <View style={styles.footerRow}>
          <AppText variant="caption" color="muted">Theme</AppText>
          <ThemeToggle />
        </View>
        <View style={styles.footerRow}>
          <View style={[styles.avatar, { backgroundColor: colors.surfaceAlt }]}>
            <AppText variant="subtitle">{name.charAt(0).toUpperCase()}</AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="subtitle" style={{ fontSize: 14 }} numberOfLines={1}>{name}</AppText>
            <AppText variant="caption" color="muted" numberOfLines={1}>{user?.email ?? "Personal account"}</AppText>
          </View>
        </View>
      </View>
    </View>
  );
}

// Your accounts and their balances, like a wallet list.
function SidebarAccounts() {
  const { colors } = useTheme();
  const { accounts } = useData();
  if (accounts.length === 0) return null;
  const total = accounts.reduce((s, a) => s + a.balance, 0);
  return (
    <View style={{ marginTop: spacing.xl }}>
      <View style={[styles.accRow, { marginBottom: spacing.xs }]}>
        <AppText variant="label" color="muted" style={{ flex: 1 }}>Accounts</AppText>
        <AppText variant="caption" numeric>{formatEUR(total)}</AppText>
      </View>
      {accounts.slice(0, 6).map((a) => (
        <Pressable key={a.id} onPress={() => router.replace("/accounts" as Href)} style={styles.accRow} accessibilityRole="link">
          <View style={[styles.accDot, { backgroundColor: a.color }]} />
          <AppText variant="caption" numberOfLines={1} style={{ flex: 1, color: colors.muted }}>{a.name}</AppText>
          <AppText variant="caption" numeric color={a.balance < 0 ? "danger" : "text"}>{formatEUR(a.balance)}</AppText>
        </Pressable>
      ))}
      <Pressable onPress={() => router.replace("/accounts" as Href)} style={styles.accRow} accessibilityRole="link">
        <Plus size={14} color={colors.muted} />
        <AppText variant="caption" color="muted">Add account</AppText>
      </Pressable>
    </View>
  );
}

function SidebarItem({
  href, label, Icon, active,
}: { href: string; label: string; Icon: (typeof NAV_ITEMS)[number]["Icon"]; active: boolean }) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={() => !active && router.replace(href as Href)}
      onHoverIn={() => setHovered(true)}
      onHoverOut={() => setHovered(false)}
      style={[
        styles.item,
        { backgroundColor: active ? colors.surfaceAlt : hovered ? colors.bg : "transparent" },
      ]}
    >
      {/* green indicator on the active item */}
      <View style={[styles.indicator, { backgroundColor: active ? colors.accent : "transparent" }]} />
      <Icon size={19} color={active ? colors.accent : colors.muted} strokeWidth={active ? 2.4 : 2} />
      <AppText variant="subtitle" style={{ fontSize: 15, color: active ? colors.text : colors.muted }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sidebar: { width: 248, borderRightWidth: 1, paddingHorizontal: spacing.md, paddingTop: spacing.xl, paddingBottom: spacing.lg },
  logoRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.sm },
  logo: { width: 32, height: 32, borderRadius: radius.sm + 2, alignItems: "center", justifyContent: "center" },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm, paddingHorizontal: spacing.sm },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, height: 44, paddingRight: spacing.md, borderRadius: radius.md, overflow: "hidden" },
  indicator: { width: 3, height: 20, borderRadius: 2, marginRight: spacing.xs },
  footer: { borderTopWidth: 1, paddingTop: spacing.lg, gap: spacing.lg, paddingHorizontal: spacing.sm },
  footerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
  accRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.sm, height: 30 },
  accDot: { width: 8, height: 8, borderRadius: 4 },
  avatar: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
