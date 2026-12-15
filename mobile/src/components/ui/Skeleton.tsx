import { useEffect, useRef } from "react";
import { Animated, DimensionValue, Platform, ViewStyle } from "react-native";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

// A grey placeholder block that gently pulses while content loads.
export function Skeleton({ width = "100%", height = 14, style, round }: {
  width?: DimensionValue; height?: number; style?: ViewStyle; round?: boolean;
}) {
  const { colors } = useTheme();
  const pulse = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== "web" }),
        Animated.timing(pulse, { toValue: 0.5, duration: 700, useNativeDriver: Platform.OS !== "web" }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        { width, height, borderRadius: round ? height / 2 : radius.sm, backgroundColor: colors.surfaceAlt, opacity: pulse },
        style,
      ]}
    />
  );
}
