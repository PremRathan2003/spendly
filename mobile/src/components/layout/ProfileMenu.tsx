import React, { useRef, useState } from "react";
import { Linking, Modal, Platform, Pressable, StyleSheet, View, useWindowDimensions } from "react-native";
import { Href, router } from "expo-router";
import { Bug, ChevronsUpDown, LogOut, Moon, Settings, Sun } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { radius, spacing } from "@/constants/theme";
import { useAuth, useDisplayName } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { CONTACT_EMAIL } from "@/lib/features";

const MENU_W = 264;

/**
 * Your name + avatar. Tap it for a small menu: settings, dark mode, report a problem, log out.
 * `compact` = just the avatar, menu opens downwards (phone header).
 */
export function ProfileMenu({ compact, iconOnly }: { compact?: boolean; iconOnly?: boolean }) {
  const { colors, isDark, setMode } = useTheme();
  const { user, signOut } = useAuth();
  const name = useDisplayName();
  const { height: winH } = useWindowDimensions();
  const anchor = useRef<React.ComponentRef<typeof Pressable>>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [busy, setBusy] = useState(false);

  const show = () => anchor.current?.measureInWindow((x: number, y: number, w: number, h: number) => { setPos({ x, y, w, h }); setOpen(true); });
  const close = () => setOpen(false);
  const go = (fn: () => void) => () => { close(); fn(); };

  const initial = (name || "?").charAt(0).toUpperCase();
  const avatar = (size: number) => (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.accent }]}>
      <AppText variant="subtitle" style={{ color: colors.onAccent, fontSize: size * 0.42 }}>{initial}</AppText>
    </View>
  );

  const menuPos = compact
    ? { top: pos.y + pos.h + 8, left: Math.max(8, pos.x + pos.w - MENU_W), width: MENU_W }
    : iconOnly
      ? { bottom: winH - pos.y - pos.h, left: pos.x + pos.w + 12, width: MENU_W }
      : { bottom: winH - pos.y + 8, left: pos.x, width: Math.max(MENU_W, pos.w) };
  const avatarOnly = compact || iconOnly;

  return (
    <>
      <Pressable ref={anchor} onPress={show} accessibilityRole="button" accessibilityLabel="Account menu"
        style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [
          avatarOnly ? { borderRadius: 999 } : [styles.trigger, { borderColor: colors.border }],
          { backgroundColor: avatarOnly ? "transparent" : open || hovered ? colors.surfaceAlt : "transparent", opacity: pressed ? 0.85 : 1 },
        ]}>
        {avatarOnly ? avatar(36) : (
          <>
            {avatar(34)}
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="subtitle" style={{ fontSize: 14 }} numberOfLines={1}>{name}</AppText>
              <AppText variant="caption" color="muted" numberOfLines={1}>{user?.email ?? ""}</AppText>
            </View>
            <ChevronsUpDown size={16} color={colors.muted} />
          </>
        )}
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close menu" />
        <View style={[styles.menu, menuPos, {
          backgroundColor: colors.surface, borderColor: colors.border,
          ...(Platform.OS === "web" ? { boxShadow: "0 12px 32px rgba(0,0,0,0.28)" } : { shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 20, elevation: 12 }),
        }]}>
          {avatarOnly && (
            <View style={[styles.head, { borderBottomColor: colors.border }]}>
              <AppText variant="subtitle" numberOfLines={1}>{name}</AppText>
              <AppText variant="caption" color="muted" numberOfLines={1}>{user?.email ?? ""}</AppText>
            </View>
          )}
          <Item icon={<Settings size={17} color={colors.muted} />} label="Profile and settings" onPress={go(() => router.push("/more" as Href))} />

          {/* Dark mode switch */}
          <Pressable onPress={() => setMode(isDark ? "light" : "dark")} accessibilityRole="switch" accessibilityState={{ checked: isDark }}
            style={({ hovered }: { hovered?: boolean }) => [styles.item, hovered && { backgroundColor: colors.surfaceAlt }]}>
            <Moon size={17} color={colors.muted} />
            <AppText style={{ flex: 1 }}>Dark mode</AppText>
            <Sun size={14} color={isDark ? colors.muted : colors.warning} />
            <View style={[styles.track, { backgroundColor: isDark ? colors.accent : colors.border }]}>
              <View style={[styles.knob, { transform: [{ translateX: isDark ? 18 : 0 }] }]} />
            </View>
            <Moon size={14} color={isDark ? colors.text : colors.muted} />
          </Pressable>

          <Item icon={<Bug size={17} color={colors.muted} />} label="Report a problem"
            onPress={go(() => Linking.openURL(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Spendly – problem report")}`))} />

          <View style={[styles.sep, { backgroundColor: colors.border }]} />
          <Item icon={<LogOut size={17} color={colors.danger} />} label={busy ? "Logging out…" : "Log out"} danger
            onPress={async () => { setBusy(true); close(); await signOut(); }} />
        </View>
      </Modal>
    </>
  );
}

function Item({ icon, label, onPress, danger }: { icon: React.ReactNode; label: string; onPress: () => void; danger?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="menuitem"
      style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.item, (hovered || pressed) && { backgroundColor: colors.surfaceAlt }]}>
      {icon}
      <AppText color={danger ? "danger" : "text"} style={{ flex: 1 }}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.sm, borderRadius: radius.lg, borderWidth: 1 },
  avatar: { alignItems: "center", justifyContent: "center" },
  menu: { position: "absolute", borderWidth: 1, borderRadius: radius.lg, padding: 6 },
  head: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.md, marginBottom: 4, borderBottomWidth: 1 },
  item: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44, paddingHorizontal: spacing.md, borderRadius: radius.md },
  track: { width: 40, height: 22, borderRadius: 11, padding: 2, justifyContent: "center" },
  knob: { width: 18, height: 18, borderRadius: 9, backgroundColor: "#FFFFFF" },
  sep: { height: 1, marginVertical: 4, marginHorizontal: spacing.sm },
});
