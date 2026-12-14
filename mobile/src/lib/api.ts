import Constants from "expo-constants";
import { Platform } from "react-native";
import { supabase } from "./supabase";

/**
 * Where the FastAPI backend lives.
 * - Browser on your Mac: http://localhost:8000
 * - iPhone in Expo Go: "localhost" would mean the phone itself, so we use your Mac's
 *   Wi-Fi address, which Expo already knows (the same one Metro runs on).
 * - Set EXPO_PUBLIC_API_URL in mobile/.env to override (e.g. once the API is deployed).
 */
function resolveApiUrl() {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  if (Platform.OS === "web") return "http://localhost:8000";
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:8000` : "http://localhost:8000";
}

export const API_URL = resolveApiUrl();

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Calls the Spendly API with your login token attached. Throws ApiError with a readable message. */
export async function api<T>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession(); // refreshes the token if it has expired
  const token = data.session?.access_token;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 70000); // allows for the free server waking up (~1 min)
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, `Can't reach the Spendly server (${API_URL}). Is the backend running?`);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const d = json?.detail;
    const msg =
      typeof d === "string" ? d
      : Array.isArray(d) ? d.map((x: { msg?: string }) => x.msg).join(", ")
      : `Request failed (${res.status})`;
    throw new ApiError(res.status, msg);
  }
  return json as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
