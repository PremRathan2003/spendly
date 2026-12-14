import { ActivityIndicator, View } from "react-native";
import { Slot } from "expo-router";
import { CloudOff, RefreshCw } from "lucide-react-native";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { spacing } from "@/constants/theme";
import { useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

// Desktop: [Sidebar | Screen]    Mobile: [Screen] over [Bottom tabs]
export default function TabsLayout() {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();
  const { status, error, refresh, refreshing } = useData();

  let content = <Slot />;
  if (status === "loading") {
    content = (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md }}>
        <ActivityIndicator color={colors.accent} />
        <AppText color="muted">Loading your money…</AppText>
      </View>
    );
  } else if (status === "error") {
    content = (
      <View style={{ flex: 1, justifyContent: "center", padding: spacing.lg, width: "100%", maxWidth: 520, alignSelf: "center" }}>
        <EmptyState
          icon={<CloudOff size={26} color={colors.danger} />}
          title="Couldn't load your data"
          text={error ?? "Something went wrong."}
          action={<Button title="Try again" loading={refreshing} onPress={refresh} icon={<RefreshCw size={16} color={colors.onAccent} />} />}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: isDesktop ? "row" : "column", backgroundColor: colors.bg }}>
      {isDesktop && <Sidebar />}
      <View style={{ flex: 1 }}>{content}</View>
      {!isDesktop && <BottomTabBar />}
    </View>
  );
}
