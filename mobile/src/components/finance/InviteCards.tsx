import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Users } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { errorMessage } from "@/lib/api";

// "Priya invited you to Home" — accept or decline. Shown on Home and Accounts.
export function InviteCards() {
  const { colors } = useTheme();
  const { invites, acceptInvite, declineInvite } = useData();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (invites.length === 0) return null;

  const run = async (key: string, fn: () => Promise<void>) => {
    setBusy(key);
    setError(null);
    try { await fn(); } catch (e) { setError(errorMessage(e)); } finally { setBusy(null); }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      {invites.map((i) => (
        <Card key={i.id} style={[styles.card, { borderColor: colors.accent }]}>
          <View style={[styles.icon, { backgroundColor: colors.surfaceAlt }]}><Users size={20} color={colors.accent} /></View>
          <View style={{ flex: 1, minWidth: 200 }}>
            <AppText variant="subtitle">{i.invitedBy.split("@")[0]} invited you to “{i.accountName}”</AppText>
            <AppText variant="caption" color="muted">A shared wallet: you'll both see and add to the same transactions.</AppText>
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Button title="Decline" variant="ghost" loading={busy === `d${i.id}`} onPress={() => run(`d${i.id}`, () => declineInvite(i.id))} />
            <Button title="Join" loading={busy === `a${i.id}`} onPress={() => run(`a${i.id}`, () => acceptInvite(i.id))} />
          </View>
        </Card>
      ))}
      {error && <Notice tone="danger" text={error} />}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
  icon: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
});
