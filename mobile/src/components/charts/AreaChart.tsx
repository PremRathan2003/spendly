import { useState } from "react";
import { View } from "react-native";
import Svg, { Defs, LinearGradient, Path, Stop } from "react-native-svg";
import { AppText } from "@/components/ui/AppText";
import { useTheme } from "@/context/ThemeContext";

// Smooth line with a soft fill underneath. Measures its own width.
export function AreaChart({ values, color, height = 130, left, right }: {
  values: number[]; color?: string; height?: number; left?: string; right?: string;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const stroke = color ?? colors.accent;
  const id = `g${stroke.replace(/[^a-z0-9]/gi, "")}`;

  let line = "", area = "";
  if (width > 0 && values.length > 0) {
    const pts = values.length === 1 ? [values[0], values[0]] : values;
    const min = Math.min(...pts), max = Math.max(...pts);
    const span = max - min || 1;
    const pad = 6;
    const xy = pts.map((v, i) => [
      (i / (pts.length - 1)) * width,
      pad + (1 - (v - min) / span) * (height - pad * 2),
    ]);
    line = `M${xy[0][0]},${xy[0][1]}`;
    for (let i = 1; i < xy.length; i++) {
      const [x0, y0] = xy[i - 1], [x1, y1] = xy[i];
      const cx = (x0 + x1) / 2;
      line += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }
    area = `${line} L${width},${height} L0,${height} Z`;
  }

  return (
    <View>
      <View style={{ height }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {width > 0 && (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stroke} stopOpacity={0.28} />
                <Stop offset="1" stopColor={stroke} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={area} fill={`url(#${id})`} />
            <Path d={line} stroke={stroke} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          </Svg>
        )}
      </View>
      {(left || right) && (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
          <AppText variant="caption" color="muted">{left}</AppText>
          <AppText variant="caption" color="muted">{right}</AppText>
        </View>
      )}
    </View>
  );
}
