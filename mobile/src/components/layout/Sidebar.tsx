import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View, ViewStyle } from "react-native";
import { Href, router, usePathname } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ChartColumn, ChevronDown, ChevronRight, PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { SIDEBAR_ITEMS, isActive } from "@/constants/nav";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { formatEUR } from "@/lib/format";
import { ProfileMenu } from "./ProfileMenu";

const KEY = "spendly.sidebarCollapsed";
const OPEN_W = 260;
const RAIL_W = 76;
const webOnly = (s: object) => (Platform.OS === "web" ? (s as ViewStyle) : {});

/** Remembers whether the sidebar is collapsed; Ctrl/Cmd + B toggles it on the web. */
function useCollapsed() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v === "1" && setCollapsed(true)).catch(() => {});
  }, []);
  const toggle = () => setCollapsed((c) => {
    AsyncStorage.setItem(KEY, c ? "0" : "1").catch(() => {});
    return !c;
  });
  useEffect(() => {
    if (Platform.OS !== "web" || typeof document === "undefined") return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") { e.preventDefault(); toggle(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return { collapsed, toggle };
}

export function Sidebar() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const { collapsed, toggle } = useCollapsed();
  const ToggleIcon = collapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <View style={[styles.outer, { width: collapsed ? RAIL_W + 24 : OPEN_W + 24 }, webOnly({ transition: "width 180ms ease" })]}>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }, collapsed && styles.panelRail]}>
        {/* Logo + collapse button */}
        <View style={[styles.top, collapsed && { flexDirection: "column", gap: spacing.md }]}>
          <Pressable onPress={() => router.replace("/" as Href)} style={styles.brand} accessibilityRole="link" accessibilityLabel="Spendly home">
            <View style={[styles.logo, { backgroundColor: colors.accent }]}>
              <ChartColumn size={18} color={colors.onAccent} strokeWidth={2.6} />
            </View>
            {!collapsed && <AppText variant="title" style={{ fontSize: 20 }}>Spendly</AppText>}
          </Pressable>
          <IconButton label={collapsed ? "Expand sidebar (⌘B)" : "Collapse sidebar (⌘B)"} onPress={toggle} showTip={collapsed}>
            <ToggleIcon size={19} color={colors.muted} />
          </IconButton>
        </View>

        {/* Navigation */}
        <View style={{ gap: 2, marginTop: spacing.xl }}>
          {SIDEBAR_ITEMS.map((item) => (
            <NavItem key={item.href} {...item} active={isActive(pathname, item.href)} collapsed={collapsed} />
          ))}
        </View>

        {!collapsed && <SidebarAccounts />}

        <View style={{ flex: 1 }} />

        {/* Account menu */}
        <View style={collapsed ? { alignItems: "center" } : undefined}>
          <ProfileMenu iconOnly={collapsed} />
        </View>
      </View>
    </View>
  );
}

/** Icon button with a tooltip to its right (used when collapsed). */
function IconButton({ label, onPress, children, showTip }: { label: string; onPress: () => void; children: React.ReactNode; showTip?: boolean }) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      style={[styles.iconBtn, { backgroundColor: hovered ? colors.surfaceAlt : "transparent" }]}>
      {children}
      {showTip && hovered && <Tooltip text={label} />}
    </Pressable>
  );
}

function Tooltip({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View pointerEvents="none" style={[styles.tip, { backgroundColor: colors.text }]}>
      <AppText variant="caption" numberOfLines={1} style={{ color: colors.bg, fontWeight: "600" }}>{text}</AppText>
    </View>
  );
}

function NavItem({ href, label, Icon, active, collapsed }: {
  href: string; label: string; Icon: (typeof SIDEBAR_ITEMS)[number]["Icon"]; active: boolean; collapsed: boolean;
}) {
  const { colors } = useTheme();
  const [hovered, setHovered] = useState(false);
  return (
    <Pressable
      accessibilityRole="link" accessibilityLabel={label} accessibilityState={{ selected: active }}
      onPress={() => !active && router.replace(href as Href)}
      onHoverIn={() => setHovered(true)} onHoverOut={() => setHovered(false)}
      style={[
        styles.item,
        collapsed && styles.itemRail,
        { backgroundColor: active ? colors.surfaceAlt : hovered ? colors.bg : "transparent" },
      ]}
    >
      <Icon size={20} color={active ? colors.accent : hovered ? colors.text : colors.muted} strokeWidth={active ? 2.4 : 2} />
      {!collapsed && (
        <AppText variant="subtitle" style={{ fontSize: 15, color: active || hovered ? colors.text : colors.muted }}>{label}</AppText>
      )}
      {!collapsed && active && <View style={[styles.activeDot, { backgroundColor: colors.accent }]} />}
      {collapsed && hovered && <Tooltip text={label} />}
    </Pressable>
  );
}

/** Your accounts with balances — folds away with the chevron. */
function SidebarAccounts() {
  const { colors } = useTheme();
  const { accounts } = useData();
  const [open, setOpen] = useState(true);
  if (accounts.length === 0) return null;
  const total = accounts.reduce((s, a) => s + a.balance, 0);
  const Chevron = open ? ChevronDown : ChevronRight;
  return (
    <View style={{ marginTop: spacing.xl, gap: 2 }}>
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={({ hovered }: { hovered?: boolean }) => [styles.accRow, { backgroundColor: hovered ? colors.bg : "transparent" }]}>
        <Chevron size={15} color={colors.muted} />
        <AppText variant="caption" color="muted" style={{ flex: 1, fontWeight: "600" }}>Accounts</AppText>
        <AppText variant="caption" numeric style={{ fontWeight: "600" }}>{formatEUR(total)}</AppText>
      </Pressable>
      {open && accounts.slice(0, 6).map((a) => (
        <Pressable key={a.id} onPress={() => router.replace("/accounts" as Href)} accessibilityRole="link"
          style={({ hovered }: { hovered?: boolean }) => [styles.accRow, { backgroundColor: hovered ? colors.bg : "transparent" }]}>
          <View style={[styles.accDot, { backgroundColor: a.color }]} />
          <AppText variant="caption" numberOfLines={1} style={{ flex: 1, color: colors.text }}>{a.name}</AppText>
          <AppText variant="caption" numeric color={a.balance < 0 ? "danger" : "muted"}>{formatEUR(a.balance)}</AppText>
        </Pressable>
      ))}
      {open && (
        <Pressable onPress={() => router.replace("/accounts" as Href)} accessibilityRole="link"
          style={({ hovered }: { hovered?: boolean }) => [styles.accRow, { backgroundColor: hovered ? colors.bg : "transparent" }]}>
          <Plus size={15} color={colors.muted} />
          <AppText variant="caption" color="muted">Add account</AppText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: { padding: 12, paddingRight: 0, zIndex: 10 },
  panel: { flex: 1, borderWidth: 1, borderRadius: radius.xl, paddingHorizontal: spacing.md, paddingTop: spacing.lg, paddingBottom: spacing.md, overflow: "visible" },
  panelRail: { paddingHorizontal: spacing.sm, alignItems: "center" },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.xs },
  brand: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  logo: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 36, height: 36, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, height: 44, paddingHorizontal: spacing.md, borderRadius: radius.md },
  itemRail: { width: 48, paddingHorizontal: 0, justifyContent: "center" },
  activeDot: { width: 6, height: 6, borderRadius: 3, marginLeft: "auto" },
  tip: { position: "absolute", left: 56, top: 8, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.sm, zIndex: 50 },
  accRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, paddingHorizontal: spacing.md, height: 34, borderRadius: radius.sm },
  accDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 3 },
});
