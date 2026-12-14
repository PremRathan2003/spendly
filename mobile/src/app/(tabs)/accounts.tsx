import { StyleSheet, View } from "react-native";
import { Landmark, ShieldCheck } from "lucide-react-native";
import { Screen } from "@/components/layout/Screen";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { radius, spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { formatEUR } from "@/lib/format";

export default function Accounts() {
  const { colors } = useTheme();
  const { accounts } = useData();
  const total = accounts.reduce((s, a) => s + a.balance, 0);

  return (
    <Screen title="Accounts" subtitle="Your banks and balances">
      <Card>
        <AppText variant="label" color="muted">Across all accounts</AppText>
        <AppText variant="display" numeric style={{ marginTop: spacing.xs }}>{formatEUR(total)}</AppText>
        <AppText variant="caption" color="muted">{accounts.length} accounts · demo data</AppText>
      </Card>

      <Card padded={false}>
        {accounts.map((a, i) => (
          <View key={a.id} style={[styles.row, i < accounts.length - 1 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
            <View style={[styles.bank, { backgroundColor: a.color }]}>
              <Landmark size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="subtitle" style={{ fontSize: 15 }}>{a.name}</AppText>
              <AppText variant="caption" color="muted">{a.type}</AppText>
            </View>
            <AppText variant="subtitle" numeric>{formatEUR(a.balance)}</AppText>
          </View>
        ))}
      </Card>

      <Card style={styles.connect}>
        <View style={[styles.bank, { backgroundColor: colors.surfaceAlt }]}>
          <ShieldCheck size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
          <AppText variant="subtitle">Connect another bank</AppText>
          <AppText variant="caption" color="muted">
            Securely link AIB, Bank of Ireland, Revolut and more through Open Banking. Read-only, and you can remove access any time.
          </AppText>
        </View>
        <Button title="Connect bank" variant="secondary" />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  bank: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  connect: { flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap" },
});
