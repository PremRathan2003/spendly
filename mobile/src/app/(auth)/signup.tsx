import { useState } from "react";
import { Pressable, View } from "react-native";
import { Href, router } from "expo-router";
import { Mail, User } from "lucide-react-native";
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

export default function Signup() {
  const { colors } = useTheme();
  const { signUp, configured } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const longEnough = password.length >= 8;

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (!name.trim()) return setError("Enter your name.");
    if (!isEmail(email)) return setError("Enter a valid email address.");
    if (!longEnough) return setError("Password must be at least 8 characters.");
    setLoading(true);
    const res = await signUp(name.trim(), email.trim(), password);
    setLoading(false);
    if (res.error) return setError(res.error);
    if (res.needsConfirm) setInfo(`Almost done! We've sent a confirmation link to ${email.trim()}. Open it, then log in.`);
    // if email confirmation is off, you're signed in and the dashboard opens automatically
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Free to use. Takes less than a minute."
      footer={
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 4 }}>
          <AppText color="muted">Already have an account?</AppText>
          <Pressable accessibilityRole="link" onPress={() => router.replace("/login" as Href)}>
            <AppText color="accent" style={{ fontFamily: "Inter_600SemiBold" }}>Log in</AppText>
          </Pressable>
        </View>
      }
    >
      {!configured && <Notice tone="warning" text="Supabase isn't connected yet. Add your project URL and key to mobile/.env, then restart Expo." />}

      <Input label="Name" icon={<User size={18} color={colors.muted} />} placeholder="Your first name"
        value={name} onChangeText={setName} autoComplete="name" textContentType="givenName" returnKeyType="next" />
      <Input label="Email" icon={<Mail size={18} color={colors.muted} />} placeholder="you@example.com"
        value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"
        autoCorrect={false} autoComplete="email" textContentType="emailAddress" returnKeyType="next" />
      <View style={{ gap: spacing.xs }}>
        <Input
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoComplete="new-password"
          textContentType="newPassword"
          returnKeyType="go"
          onSubmitEditing={submit}
          right={<PasswordToggle shown={show} onToggle={() => setShow((s) => !s)} />}
        />
        <AppText variant="caption" color={password && !longEnough ? "warning" : "muted"}>
          {password && longEnough ? "✓ Good length" : "Use 8 or more characters"}
        </AppText>
      </View>

      {error && <Notice tone="danger" text={error} />}
      {info && <Notice tone="success" text={info} />}

      <Button title="Create account" onPress={submit} loading={loading} fullWidth />
    </AuthShell>
  );
}
