import { StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/context/ThemeContext";

type Slice = { value: number; color: string };

export function DonutChart({ data, size = 190, thickness = 22, label, value }: {
  data: Slice[]; size?: number; thickness?: number; label?: string; value?: string;
}) {
  const { colors } = useTheme();
  const r = (size - thickness) / 2;
  const C = 2 * Math.PI * r;
  const total = data.reduce((s, d) => s + d.value, 0);
  const gap = data.length > 1 ? 3 : 0;

  // pre-compute each arc's length and starting point
  const arcs: { len: number; start: number; color: string }[] = [];
  let acc = 0;
  for (const d of data) {
    const len = total > 0 ? (d.value / total) * C : 0;
    arcs.push({ len: Math.max(len - gap, 0), start: acc, color: d.color });
    acc += len;
  }

  return (
    <View style={{ width: size, height: size }}>
      {/* rotate so the first slice starts at 12 o'clock */}
      <Svg width={size} height={size} style={{ transform: [{ rotate: "-90deg" }] }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceAlt} strokeWidth={thickness} fill="none" />
          {arcs.map((a, i) => (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={a.color}
              strokeWidth={thickness}
              fill="none"
              strokeDasharray={`${a.len} ${C - a.len}`}
              strokeDashoffset={-a.start}
            />
          ))}
      </Svg>
      <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}>
        {label ? <AppText variant="caption" color="muted">{label}</AppText> : null}
        {value ? <AppText variant="title" numeric>{value}</AppText> : null}
      </View>
    </View>
  );
}
