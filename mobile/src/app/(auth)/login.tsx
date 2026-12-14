import { useState } from "react";
import { Pressable, View } from "react-native";
import { Href, router } from "expo-router";
import { Mail } from "lucide-react-native";
import { AuthShell } from "@/components/layout/AuthShell";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Notice } from "@/components/ui/Notice";
import { PasswordToggle } from "@/components/ui/PasswordToggle";
import { spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { isEmail } from "@/lib/validate";

export default function Login() {
  const { colors } = useTheme();
  const { signIn, resetPassword, configured } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!isEmail(email)) return setError("Enter a valid email address.");
    if (!password) return setError("Enter your password.");
    setLoading(true);
    const err = await signIn(email.trim(), password);
    setLoading(false);
    if (err) setError(err);
    // on success the app switches to the dashboard automatically
  };

  const forgot = async () => {
    setError(null);
    setInfo(null);
    if (!isEmail(email)) return setError('Type your email above first, then tap "Forgot password?".');
    const err = await resetPassword(email.trim());
    if (err) setError(err);
    else setInfo("If an account exists for that email, we've sent a password reset link.");
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see all your money in one place."
      footer={
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 4 }}>
          <AppText color="muted">New to Spendly?</AppText>
          <Pressable accessibilityRole="link" onPress={() => router.replace("/signup" as Href)}>
            <AppText color="accent" style={{ fontFamily: "Inter_600SemiBold" }}>Create an account</AppText>
          </Pressable>
        </View>
      }
    >
      {!configured && <Notice tone="warning" text="Supabase isn't connected yet. Add your project URL and key to mobile/.env, then restart Expo." />}

      <Input
        label="Email"
        icon={<Mail size={18} color={colors.muted} />}
        placeholder="you@example.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />
      <View style={{ gap: spacing.sm }}>
        <Input
          label="Password"
          placeholder="Your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          right={<PasswordToggle shown={show} onToggle={() => setShow((s) => !s)} />}
        />
        <Pressable accessibilityRole="button" onPress={forgot} style={{ alignSelf: "flex-end" }} hitSlop={8}>
          <AppText variant="caption" color="accent">Forgot password?</AppText>
        </Pressable>
      </View>

      {error && <Notice tone="danger" text={error} />}
      {info && <Notice tone="success" text={info} />}

      <Button title="Log in" onPress={submit} loading={loading} fullWidth />
    </AuthShell>
  );
}
