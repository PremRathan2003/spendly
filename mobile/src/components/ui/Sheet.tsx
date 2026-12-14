import React from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { AppText } from "./AppText";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

// Phone: bottom sheet that slides up.  Desktop: centred dialog.
export function Sheet({ visible, onClose, title, children }: {
  visible: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType={isDesktop ? "fade" : "slide"} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={[styles.root, isDesktop ? styles.center : styles.bottom]}
      >
        <Pressable accessibilityLabel="Close" onPress={onClose} style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(0,0,0,0.55)" }]} />
        <View
          style={[
            styles.panel,
            { backgroundColor: colors.surface, borderColor: colors.border },
            isDesktop ? styles.dialog : [styles.sheet, { paddingBottom: Math.max(insets.bottom, spacing.lg) }],
          ]}
        >
          {!isDesktop && <View style={[styles.handle, { backgroundColor: colors.border }]} />}
          <View style={styles.header}>
            <AppText variant="title">{title}</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              hitSlop={12}
              style={[styles.close, { backgroundColor: colors.surfaceAlt }]}
            >
              <X size={18} color={colors.text} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.lg }}>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { justifyContent: "center", alignItems: "center", padding: spacing.xl },
  bottom: { justifyContent: "flex-end" },
  panel: { borderWidth: 1 },
  dialog: { width: "100%", maxWidth: 480, maxHeight: "90%", borderRadius: radius.xl, padding: spacing.xl },
  sheet: { maxHeight: "92%", borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: spacing.lg },
  handle: { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: spacing.md },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.lg },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
