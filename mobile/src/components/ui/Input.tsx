import React, { useState } from "react";
import { Platform, StyleSheet, TextInput, TextInputProps, TextStyle, View } from "react-native";
import { AppText } from "./AppText";
import { fonts, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";

type Props = TextInputProps & { label?: string; prefix?: string; icon?: React.ReactNode; right?: React.ReactNode; large?: boolean };

const webNoOutline = (Platform.OS === "web" ? { outlineStyle: "none" } : {}) as TextStyle;

export function Input({ label, prefix, icon, right, large, style, onFocus, onBlur, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ gap: spacing.xs + 2 }}>
      {label ? <AppText variant="caption" color="muted">{label}</AppText> : null}
      <View
        style={[
          styles.box,
          { backgroundColor: colors.surfaceAlt, borderColor: focused ? colors.accent : colors.border },
          large && { minHeight: 64 },
        ]}
      >
        {icon}
        {prefix ? (
          <AppText variant="title" color="muted" style={large ? { fontSize: 28 } : { fontSize: 16 }}>{prefix}</AppText>
        ) : null}
        <TextInput
          placeholderTextColor={colors.muted}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
          style={[
            styles.input,
            { color: colors.text },
            large ? { fontSize: 28, fontFamily: fonts.bold } : { fontSize: 15, fontFamily: fonts.regular },
            webNoOutline,
            style,
          ]}
          {...rest}
        />
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: spacing.sm, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, minHeight: 48 },
  input: { flex: 1, paddingVertical: spacing.sm, minWidth: 0 },
});
