import { Pressable } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { useTheme } from "@/context/ThemeContext";

export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={shown ? "Hide password" : "Show password"}
      onPress={onToggle}
      hitSlop={10}
    >
      {shown ? <EyeOff size={18} color={colors.muted} /> : <Eye size={18} color={colors.muted} />}
    </Pressable>
  );
}
