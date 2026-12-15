import { useState } from "react";
import { Platform, Pressable, Share, View } from "react-native";
import { Href, router } from "expo-router";
import { ChevronRight, Download, Landmark, LogOut, Palette, ShieldCheck, Trash2 } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { radius, spacing } from "@/constants/theme";
import { useAuth, useDisplayName } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { errorMessage } from "@/lib/api";
import { CategoriesManager } from "@/components/finance/CategoriesManager";
import { todayISO } from "@/lib/date";
import { BANKING_ENABLED } from "@/lib/features";

export default function More() {
  const { colors } = useTheme();
  const { user, signOut } = useAuth();
  const { exportData, deleteAllData, deleteAccount, banks } = useData();
  const name = useDisplayName();
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const doExport = async () => {
    setBusy("export");
    setNotice(null);
    try {
      const json = JSON.stringify(await exportData(), null, 2);
      const filename = `spendly-export-${todayISO()}.json`;
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        await Share.share({ title: filename, message: json });
      }
      setNotice({ tone: "success", text: "Your data was exported." });
    } catch (e) {
      setNotice({ tone: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const rows = [
    { Icon: Palette, label: "Appearance", right: <ThemeToggle /> },
    ...(BANKING_ENABLED
      ? [{ Icon: Landmark, label: "Bank connections", hint: banks.length ? `${banks.length} connected` : "None", onPress: () => router.push("/accounts" as Href) }]
      : []),
    { Icon: ShieldCheck, label: "Privacy policy", onPress: () => router.push("/privacy" as Href) },
    { Icon: Download, label: busy === "export" ? "Preparing export…" : "Export my data", hint: "JSON", onPress: doExport },
    { Icon: Trash2, label: "Delete data or account", danger: true, onPress: () => setConfirmDelete(true) },
    { Icon: LogOut, label: busy === "signout" ? "Signing out…" : "Sign out", onPress: async () => { setBusy("signout"); await signOut(); } },
  ];

  return (
    <Screen title="Settings" subtitle="Your account, categories and data">
      <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: "center", justifyContent: "center" }}>
          <AppText variant="title" style={{ color: colors.onAccent }}>{name.charAt(0).toUpperCase()}</AppText>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="subtitle">{name}</AppText>
          <AppText variant="caption" color="muted" numberOfLines={1}>{user?.email}</AppText>
        </View>
      </Card>

      {notice && <Notice tone={notice.tone} text={notice.text} />}

      <Card padded={false}>
        {rows.map(({ Icon, label, right, danger, onPress, hint }, i) => (
          <Pressable
            key={label}
            disabled={!onPress || busy !== null}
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
            {hint ? <AppText variant="caption" color="muted">{hint}</AppText> : null}
            {right ?? (!danger && label !== "Appearance" ? <ChevronRight size={18} color={colors.muted} /> : null)}
          </Pressable>
        ))}
      </Card>

      <CategoriesManager />

      <AppText variant="caption" color="muted" style={{ textAlign: "center" }}>
        {BANKING_ENABLED ? "Spendly · Your data is stored in the EU · Bank access is read-only" : "Spendly · Your data is stored in the EU"}
      </AppText>

      <Sheet visible={confirmDelete} onClose={() => setConfirmDelete(false)} title="Delete your data?">
        <AppText color="muted" style={{ lineHeight: 22 }}>
          This permanently deletes all your accounts, transactions and budgets, and disconnects every bank (withdrawing
          Spendly's access at the bank). It can't be undone. Choose whether to keep your login so you can start again, or
          delete your account completely.
        </AppText>
        <Notice tone="danger" text="Tip: use “Export my data” first if you want a copy." />
        <Button
          title="Delete my data, keep my login" variant="secondary" fullWidth loading={busy === "delete"}
          icon={<Trash2 size={16} color={colors.danger} />}
          onPress={async () => {
            setBusy("delete");
            try {
              await deleteAllData();
              setConfirmDelete(false);
              setNotice({ tone: "success", text: "All your data was deleted." });
            } catch (e) {
              setNotice({ tone: "danger", text: errorMessage(e) });
              setConfirmDelete(false);
            } finally {
              setBusy(null);
            }
          }}
        />
        <Button
          title="Delete my account permanently" variant="danger" fullWidth loading={busy === "account"}
          icon={<Trash2 size={16} color="#FFFFFF" />}
          onPress={async () => {
            setBusy("account");
            try {
              await deleteAccount(); // signs out → login screen
            } catch (e) {
              setNotice({ tone: "danger", text: errorMessage(e) });
              setConfirmDelete(false);
              setBusy(null);
            }
          }}
        />
        <Button title="Cancel" variant="ghost" fullWidth onPress={() => setConfirmDelete(false)} />
      </Sheet>
    </Screen>
  );
}
