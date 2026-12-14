import { Text, TextProps } from "react-native";
import { typography } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

type Props = TextProps & {
  variant?: keyof typeof typography;
  color?: "text" | "muted" | "accent" | "success" | "danger" | "warning";
  numeric?: boolean; // lines up digits for money amounts
};

export function AppText({ variant = "body", color = "text", numeric, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <Text
      style={[
        typography[variant],
        { color: colors[color] },
        numeric && { fontVariant: ["tabular-nums"] },
        style,
      ]}
      {...rest}
    />
  );
}
