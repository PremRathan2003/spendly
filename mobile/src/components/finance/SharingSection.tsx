import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { Mail, UserMinus, Users } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import type { Account, Member } from "@/data/types";
import { errorMessage } from "@/lib/api";
import { isEmail } from "@/lib/validate";

// Inside the account sheet: who's in this wallet, invite by email (owner), remove / leave.
export function SharingSection({ account, onLeft }: { account: Account; onLeft: () => void }) {
  const { colors } = useTheme();
  const { listMembers, inviteMember, removeMember } = useData();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  const isOwner = account.role !== "member";

  const reload = useCallback(async () => {
    try {
      setMembers(await listMembers(account.id));
    } catch (e) {
      setNotice({ tone: "danger", text: errorMessage(e) });
      setMembers([]);
    }
  }, [account.id, listMembers]);
  useEffect(() => { reload(); }, [reload]);

  const invite = async () => {
    if (!isEmail(email)) return setNotice({ tone: "danger", text: "Enter a valid email address." });
    setBusy("invite");
    setNotice(null);
    try {
      await inviteMember(account.id, email.trim());
      setNotice({ tone: "success", text: `Invited ${email.trim()}. Ask them to log in to Spendly with that email to accept.` });
      setEmail("");
      await reload();
    } catch (e) {
      setNotice({ tone: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const remove = async (m: Member) => {
    setBusy(m.id);
    setNotice(null);
    try {
      await removeMember(account.id, m.id);
      if (m.isMe) return onLeft();
      await reload();
    } catch (e) {
      setNotice({ tone: "danger", text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  const shared = (members?.length ?? 0) > 0;

  return (
    <View style={[styles.box, { borderColor: colors.border }]}>
      <View style={styles.row}>
        <Users size={18} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <AppText variant="subtitle" style={{ fontSize: 15 }}>Sharing</AppText>
          <AppText variant="caption" color="muted">
            {shared ? "Everyone here sees and adds to the same transactions." : "Share this wallet for a home, a couple or a trip."}
          </AppText>
        </View>
      </View>

      {members === null ? <ActivityIndicator color={colors.accent} /> : members.map((m) => (
        <View key={m.id} style={styles.row}>
          <View style={[styles.avatar, { backgroundColor: m.status === "active" ? colors.accent : colors.surfaceAlt }]}>
            <AppText variant="caption" style={{ color: m.status === "active" ? colors.onAccent : colors.muted, fontWeight: "700" }}>
              {m.email.charAt(0).toUpperCase()}
            </AppText>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <AppText numberOfLines={1}>{m.isMe ? "You" : m.email}</AppText>
            <AppText variant="caption" color="muted">{m.role === "owner" ? "Owner" : m.status === "pending" ? "Invited · waiting" : "Member"}</AppText>
          </View>
          {m.role !== "owner" && (isOwner || m.isMe) && (
            <Pressable onPress={() => remove(m)} disabled={busy !== null} accessibilityRole="button"
              accessibilityLabel={m.isMe ? "Leave wallet" : `Remove ${m.email}`} hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: colors.surfaceAlt }]}>
              {busy === m.id ? <ActivityIndicator size="small" color={colors.muted} /> : <UserMinus size={16} color={colors.danger} />}
            </Pressable>
          )}
        </View>
      ))}

      {isOwner && (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Input icon={<Mail size={16} color={colors.muted} />} placeholder="Their email" value={email} onChangeText={setEmail}
              keyboardType="email-address" autoCapitalize="none" autoCorrect={false} onSubmitEditing={invite} />
          </View>
          <Button title="Invite" onPress={invite} loading={busy === "invite"} disabled={!email.trim()} />
        </View>
      )}
      {notice && <Notice tone={notice.tone} text={notice.text} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: spacing.md, padding: spacing.md, borderRadius: radius.lg, borderWidth: 1 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  avatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
});
