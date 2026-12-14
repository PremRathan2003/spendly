import { View } from "react-native";
import { Slot } from "expo-router";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { Sidebar } from "@/components/layout/Sidebar";
import { useTheme } from "@/context/ThemeContext";
import { useBreakpoint } from "@/hooks/useBreakpoint";

// Desktop: [Sidebar | Screen]    Mobile: [Screen] over [Bottom tabs]
export default function TabsLayout() {
  const { colors } = useTheme();
  const { isDesktop } = useBreakpoint();

  return (
    <View style={{ flex: 1, flexDirection: isDesktop ? "row" : "column", backgroundColor: colors.bg }}>
      {isDesktop && <Sidebar />}
      <View style={{ flex: 1 }}>
        <Slot />
      </View>
      {!isDesktop && <BottomTabBar />}
    </View>
  );
}
