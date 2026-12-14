import { Pressable, View } from "react-native";
import { Monitor, Moon, Sun } from "lucide-react-native";
import { radius, spacing } from "@/constants/theme";
import { ThemeMode, useTheme } from "@/context/ThemeContext";

const options: { mode: ThemeMode; Icon: typeof Sun; label: string }[] = [
  { mode: "system", Icon: Monitor, label: "System theme" },
  { mode: "light", Icon: Sun, label: "Light theme" },
  { mode: "dark", Icon: Moon, label: "Dark theme" },
];

export function ThemeToggle() {
  const { mode, setMode, colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        backgroundColor: colors.surfaceAlt,
        borderRadius: radius.pill,
        padding: 3,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      {options.map(({ mode: m, Icon, label }) => {
        const active = mode === m;
        return (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            onPress={() => setMode(m)}
            style={{
              paddingVertical: spacing.xs + 2,
              paddingHorizontal: spacing.md,
              borderRadius: radius.pill,
              backgroundColor: active ? colors.surface : "transparent",
            }}
          >
            <Icon size={16} color={active ? colors.text : colors.muted} />
          </Pressable>
        );
      })}
    </View>
  );
}
