import React, { createContext, useContext, useEffect, useState } from "react";
import { AppState, Platform } from "react-native";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type AuthValue = {
  session: Session | null;
  user: User | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (name: string, email: string, password: string) => Promise<{ error: string | null; needsConfirm: boolean }>;
  resetPassword: (email: string) => Promise<string | null>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

// Turn Supabase's technical errors into messages a user understands.
function friendly(message?: string) {
  if (!message) return "Something went wrong. Please try again.";
  const m = message.toLowerCase();
  if (m.includes("invalid login")) return "Email or password is incorrect.";
  if (m.includes("already registered")) return "An account with this email already exists. Try logging in.";
  if (m.includes("email not confirmed")) return "Please confirm your email first. Check your inbox.";
  if (m.includes("rate limit")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("fetch") || m.includes("network")) return "Couldn't reach the server. Check your connection.";
  return message;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => {})
      .finally(() => setLoading(false));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // On the phone, only refresh the login token while the app is open.
  useEffect(() => {
    if (Platform.OS === "web" || !isSupabaseConfigured) return;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") supabase.auth.startAutoRefresh();
      else supabase.auth.stopAutoRefresh();
    });
    return () => sub.remove();
  }, []);

  const value: AuthValue = {
    session,
    user: session?.user ?? null,
    loading,
    configured: isSupabaseConfigured,
    signIn: async (email, password) => {
      if (!isSupabaseConfigured) return "Supabase isn't connected yet. Add your keys to mobile/.env.";
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? friendly(error.message) : null;
    },
    signUp: async (name, email, password) => {
      if (!isSupabaseConfigured) return { error: "Supabase isn't connected yet. Add your keys to mobile/.env.", needsConfirm: false };
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name } } });
      if (error) return { error: friendly(error.message), needsConfirm: false };
      return { error: null, needsConfirm: !data.session };
    },
    resetPassword: async (email) => {
      if (!isSupabaseConfigured) return "Supabase isn't connected yet.";
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      return error ? friendly(error.message) : null;
    },
    signOut: async () => {
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

// "Prem Rathan" → "Prem"; falls back to the part of the email before @
export function useDisplayName() {
  const { user } = useAuth();
  const full = (user?.user_metadata?.full_name as string | undefined)?.trim();
  if (full) return full.split(" ")[0];
  return user?.email?.split("@")[0] ?? "there";
}
