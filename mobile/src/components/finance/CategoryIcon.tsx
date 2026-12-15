import { View } from "react-native";
import { useData } from "@/context/DataContext";
import { radius } from "@/constants/theme";
import type { CategoryKey } from "@/data/types";

export function CategoryIcon({ category, size = 36 }: { category: CategoryKey; size?: number }) {
  const { Icon, color } = useData().cat(category);
  return (
    <View
      style={{
        width: size, height: size, borderRadius: radius.md,
        backgroundColor: `${color}26`, // same colour at ~15% opacity
        alignItems: "center", justifyContent: "center",
      }}
    >
      <Icon size={size * 0.5} color={color} />
    </View>
  );
}
