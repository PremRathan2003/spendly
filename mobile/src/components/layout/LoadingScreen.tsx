import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Coffee } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

// Shown while data loads: the shape of the Home screen, plus a friendly note
// if the (free-tier) server is taking a while to wake up.
export function LoadingScreen() {
  const { colors } = useTheme();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000);
    return () => clearTimeout(t);
  }, []);

  return (
    <ScrollView contentContainerStyle={styles.page} accessibilityLabel="Loading your money" accessibilityRole="progressbar">
      <View style={{ gap: spacing.sm }}>
        <Skeleton width={120} height={12} />
        <Skeleton width={200} height={26} />
      </View>

      {slow && (
        <View style={[styles.note, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
          <Coffee size={18} color={colors.accent} />
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="subtitle">Waking up the server…</AppText>
            <AppText variant="caption" color="muted">
              The first load after a quiet spell can take up to a minute. Hang tight.
            </AppText>
          </View>
        </View>
      )}

      <View style={styles.row}>
        <Card style={{ flexGrow: 2, flexBasis: 280, gap: spacing.sm }}>
          <Skeleton width={90} height={12} />
          <Skeleton width={180} height={34} />
          <Skeleton width={150} height={12} />
        </Card>
        <Card style={{ flexGrow: 1, flexBasis: 140, gap: spacing.sm }}>
          <Skeleton width={36} height={36} />
          <Skeleton width={60} height={12} />
          <Skeleton width={90} height={20} />
        </Card>
        <Card style={{ flexGrow: 1, flexBasis: 140, gap: spacing.sm }}>
          <Skeleton width={36} height={36} />
          <Skeleton width={60} height={12} />
          <Skeleton width={90} height={20} />
        </Card>
      </View>

      <Card style={{ gap: spacing.lg }}>
        <Skeleton width={160} height={14} />
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: spacing.md }}>
            <Skeleton width={40} height={40} round />
            <View style={{ flex: 1, gap: 6 }}>
              <Skeleton width="60%" height={12} />
              <Skeleton width="35%" height={10} />
            </View>
            <Skeleton width={60} height={14} />
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: spacing.lg, gap: spacing.lg, width: "100%", maxWidth: 1100, alignSelf: "center" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  note: { flexDirection: "row", gap: spacing.md, alignItems: "center", padding: spacing.md, borderRadius: 12, borderWidth: 1 },
});
