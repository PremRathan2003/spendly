import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { Landmark, Plus, RefreshCw, ShieldCheck, Unlink } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AccountSheet } from "@/components/finance/AccountSheet";
import { InviteCards } from "@/components/finance/InviteCards";
import { DemoBanner } from "@/components/finance/DemoBanner";
import { typeIcon } from "@/constants/accountTypes";
import type { Account } from "@/data/types";
import { BankPickerSheet } from "@/components/finance/BankPickerSheet";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { errorMessage } from "@/lib/api";
import { formatEUR } from "@/lib/format";
import { BANKING_ENABLED } from "@/lib/features";

function ago(iso: string | null) {
  if (!iso) return "never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} days ago`;
}

export default function Accounts() {
  const { colors } = useTheme();
  const { accounts, banks, syncBanks, disconnectBank, refresh } = useData();
  const [picking, setPicking] = useState(false);
  const [sheet, setSheet] = useState<{ open: boolean; editing: Account | null }>({ open: false, editing: null });
  const params = useLocalSearchParams<{ bank?: string; added?: string }>();
  const [busy, setBusy] = useState<"connect" | "sync" | string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger" | "warning"; text: string } | null>(null);
  const total = accounts.reduce((s, a) => s + a.balance, 0);

  // Coming back from the bank's login page
  useEffect(() => {
    if (!params.bank) return;
    if (params.bank === "connected") {
      setNotice({ tone: "success", text: `Bank connected! Imported ${params.added ?? 0} transactions.` });
      refresh();
    } else if (params.bank === "cancelled") {
      setNotice({ tone: "warning", text: "Bank connection was cancelled. Nothing was shared." });
    } else {
      setNotice({ tone: "danger", text: "Couldn't connect to the bank. Please try again." });
    }
    router.setParams({ bank: undefined, added: undefined }); // clean the URL
  }, [params.bank, params.added, refresh]);

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setNotice(null);
    try {
      await fn();
    } catch (e) {
      setNotice({ tone: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen title="Accounts" subtitle="Wallets, cards and banks"
      right={<Button title="Add account" variant="secondary" onPress={() => setSheet({ open: true, editing: null })}
        icon={<Plus size={18} color={colors.text} />} />}>
      {notice && <Notice tone={notice.tone} text={notice.text} />}
      <InviteCards />
      <DemoBanner />

      <Card>
        <AppText variant="label" color="muted">Across all accounts</AppText>
        <AppText variant="display" numeric style={{ marginTop: spacing.xs }}>{formatEUR(total)}</AppText>
        <AppText variant="caption" color="muted">
          {accounts.length} {accounts.length === 1 ? "account" : "accounts"}{BANKING_ENABLED ? ` · ${banks.length} ${banks.length === 1 ? "bank" : "banks"} connected` : ""}
        </AppText>
      </Card>

      <Card padded={false}>
        {accounts.map((a, i) => {
          const Icon = typeIcon(a.type);
          return (
            <Pressable key={a.id} onPress={() => setSheet({ open: true, editing: a })} accessibilityRole="button"
              accessibilityLabel={`Edit ${a.name}`}
              style={({ hovered, pressed }: { hovered?: boolean; pressed: boolean }) => [styles.row,
                i < accounts.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border },
                (hovered || pressed) && { backgroundColor: colors.surfaceAlt }]}>
              <View style={[styles.bank, { backgroundColor: a.color }]}>
                <Icon size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="subtitle" style={{ fontSize: 15 }} numberOfLines={1}>{a.name}</AppText>
                <AppText variant="caption" color="muted" numberOfLines={1}>
                  {a.type} · {a.isDemo ? "Sample data" : a.source === "bank" ? "Synced from bank" : (a.members ?? 0) > 0 ? `Shared · ${a.members} people${a.role === "member" ? " · not yours" : ""}` : "Manual"}
                </AppText>
              </View>
              <AppText variant="subtitle" numeric color={a.balance < 0 ? "danger" : "text"}>{formatEUR(a.balance)}</AppText>
            </Pressable>
          );
        })}
      </Card>

      {BANKING_ENABLED && banks.length > 0 && (
        <View style={{ gap: spacing.sm }}>
          <View style={styles.headerRow}>
            <AppText variant="subtitle">Connected banks</AppText>
            <Button
              title="Sync now" variant="secondary" loading={busy === "sync"}
              icon={<RefreshCw size={16} color={colors.text} />}
              onPress={() => run("sync", async () => {
                const r = await syncBanks();
                setNotice(r.failed.length
                  ? { tone: "warning", text: `Couldn't sync ${r.failed.join(", ")}. You may need to reconnect.` }
                  : { tone: "success", text: r.new_transactions ? `${r.new_transactions} new transactions imported.` : "Everything's up to date." });
              })}
            />
          </View>
          <Card padded={false}>
            {banks.map((b, i) => (
              <View key={b.id} style={[styles.row, i < banks.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <View style={[styles.bank, { backgroundColor: colors.surfaceAlt }]}>
                  <Landmark size={18} color={colors.accent} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <AppText variant="subtitle" style={{ fontSize: 15 }}>{b.providerName}</AppText>
                  <AppText variant="caption" color="muted">{b.accounts} {b.accounts === 1 ? "account" : "accounts"} · synced {ago(b.lastSyncedAt)}</AppText>
                </View>
                <Button
                  title="Disconnect" variant="ghost" loading={busy === b.id}
                  icon={<Unlink size={16} color={colors.text} />}
                  onPress={() => run(b.id, async () => {
                    await disconnectBank(b.id);
                    setNotice({ tone: "success", text: `${b.providerName} disconnected. Its accounts and transactions were removed from Spendly.` });
                  })}
                />
              </View>
            ))}
          </Card>
        </View>
      )}

      {BANKING_ENABLED && (
      <Card style={styles.connect}>
        <View style={[styles.bank, { backgroundColor: colors.surfaceAlt }]}>
          <ShieldCheck size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
          <AppText variant="subtitle">{banks.length ? "Connect another bank" : "Connect your bank"}</AppText>
          <AppText variant="caption" color="muted">
            You'll log in on your bank's own secure page. Spendly gets read-only access and never sees your bank password.
            {Platform.OS !== "web" ? " While testing, connect from the desktop browser: the sandbox returns to localhost." : ""}
          </AppText>
        </View>
        <Button title="Connect bank" icon={<Landmark size={16} color={colors.onAccent} />} onPress={() => setPicking(true)} />
      </Card>
      )}

      <BankPickerSheet visible={picking} onClose={() => setPicking(false)} />
      <AccountSheet visible={sheet.open} editing={sheet.editing} onClose={() => setSheet({ open: false, editing: null })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  bank: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  connect: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.md },
});
