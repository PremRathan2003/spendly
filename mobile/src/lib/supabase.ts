import "react-native-url-polyfill/auto";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "";

export const isSupabaseConfigured = url.startsWith("https://") && key.length > 20;

const isServer = typeof window === "undefined"; // Expo web pre-renders pages on the server

export const supabase = createClient(
  isSupabaseConfigured ? url : "https://placeholder.supabase.co",
  isSupabaseConfigured ? key : "placeholder-key",
  {
    auth: {
      // phone: AsyncStorage keeps you logged in; web: browser localStorage (the default)
      storage: Platform.OS === "web" ? undefined : AsyncStorage,
      persistSession: !isServer,
      autoRefreshToken: !isServer,
      detectSessionInUrl: false,
    },
  },
);
