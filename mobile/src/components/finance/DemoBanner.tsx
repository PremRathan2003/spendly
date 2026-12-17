import { useState } from "react";
import { View } from "react-native";
import { FlaskConical } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";

// Shown while sample accounts exist, so nobody mistakes them for real money.
export function DemoBanner() {
  const { colors } = useTheme();
  const { accounts, removeDemoData } = useData();
  const [busy, setBusy] = useState(false);
  const demo = accounts.filter((a) => a.isDemo);
  if (demo.length === 0) return null;
  return (
    <Card style={{ flexDirection: "row", alignItems: "center", gap: spacing.md, flexWrap: "wrap", borderColor: colors.warning }}>
      <FlaskConical size={20} color={colors.warning} />
      <View style={{ flex: 1, minWidth: 200 }}>
        <AppText variant="subtitle">You're looking at sample data</AppText>
        <AppText variant="caption" color="muted">{demo.map((a) => a.name).join(", ")} {demo.length === 1 ? "is" : "are"} made up, just to show how Spendly works.</AppText>
      </View>
      <Button title="Remove sample data" variant="secondary" loading={busy}
        onPress={async () => { setBusy(true); try { await removeDemoData(); } finally { setBusy(false); } }} />
    </Card>
  );
}
