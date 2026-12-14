import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";
import { ChevronRight, Landmark, Lock, Search } from "lucide-react-native";
import { AppText } from "@/components/ui/AppText";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { radius, spacing } from "@/constants/theme";
import { BankProvider, useData } from "@/context/DataContext";
import { useTheme } from "@/context/ThemeContext";
import { errorMessage } from "@/lib/api";

export function BankPickerSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { listBankProviders, connectBank } = useData();
  const [banks, setBanks] = useState<BankProvider[] | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible || banks) return;
    listBankProviders().then(setBanks).catch((e) => setError(errorMessage(e)));
  }, [visible, banks, listBankProviders]);

  const shown = useMemo(
    () => (banks ?? []).filter((b) => b.name.toLowerCase().includes(query.trim().toLowerCase())),
    [banks, query],
  );

  const pick = async (b: BankProvider) => {
    setBusy(b.name);
    setError(null);
    try {
      await connectBank(b.name, b.country); // leaves the page on web; opens a secure browser on the phone
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Choose your bank">
      <View style={[styles.secure, { backgroundColor: colors.surfaceAlt }]}>
        <Lock size={16} color={colors.accent} />
        <AppText variant="caption" color="muted" style={{ flex: 1, lineHeight: 18 }}>
          You'll log in on your bank's own page. Spendly gets read-only access for 90 days and never sees your password.
        </AppText>
      </View>

      <Input icon={<Search size={18} color={colors.muted} />} placeholder="Search banks" value={query} onChangeText={setQuery} autoCorrect={false} />

      {error && <Notice tone="danger" text={error} />}
      {!banks && !error && <ActivityIndicator color={colors.accent} style={{ marginVertical: spacing.xl }} />}

      <View style={{ gap: spacing.sm }}>
        {shown.map((b) => (
          <Pressable
            key={`${b.name}-${b.country}`}
            accessibilityRole="button"
            disabled={busy !== null}
            onPress={() => pick(b)}
            style={({ pressed }) => [styles.row, { borderColor: colors.border, backgroundColor: pressed ? colors.surfaceAlt : colors.surface }]}
          >
            <View style={[styles.logo, { backgroundColor: colors.surfaceAlt }]}>
              {b.logo ? <Image source={{ uri: b.logo }} style={{ width: 28, height: 28 }} resizeMode="contain" />
                : <Landmark size={18} color={colors.text} />}
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="subtitle" style={{ fontSize: 15 }}>{b.name}</AppText>
              <AppText variant="caption" color="muted">
                {b.name === "Mock ASPSP" ? "Test bank (sandbox)" : b.beta ? "Beta" : b.country}
              </AppText>
            </View>
            {busy === b.name ? <ActivityIndicator color={colors.accent} /> : <ChevronRight size={18} color={colors.muted} />}
          </Pressable>
        ))}
        {banks && shown.length === 0 && <AppText color="muted">No banks match "{query}".</AppText>}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  secure: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start", padding: spacing.md, borderRadius: radius.md },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, padding: spacing.md, borderRadius: radius.md, borderWidth: 1 },
  logo: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
