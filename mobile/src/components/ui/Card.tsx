import { Platform, View, ViewProps, ViewStyle } from "react-native";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

const softShadow: ViewStyle = Platform.select<ViewStyle>({
  web: { boxShadow: "0 1px 3px rgba(15,23,42,0.06), 0 4px 12px rgba(15,23,42,0.04)" } as ViewStyle,
  default: {
    shadowColor: "#0F172A",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
});

export function Card({ style, padded = true, ...rest }: ViewProps & { padded?: boolean }) {
  const { colors, isDark } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          padding: padded ? spacing.lg : 0,
        },
        !isDark && softShadow,
        style,
      ]}
      {...rest}
    />
  );
}
