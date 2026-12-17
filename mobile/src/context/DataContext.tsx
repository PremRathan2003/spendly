import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import type { Account, Bank, Budget, CategoryKey, CustomCategory, Invite, Member, Plan, Txn } from "@/data/types";
import { EXPENSE_CATEGORIES, makeCategoryLookup, type CategoryInfo } from "@/constants/categories";
import { api, errorMessage } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useAuth } from "./AuthContext";

// Shapes returned by the FastAPI backend (snake_case)
type ApiAccount = { id: string; name: string; type: string; color: string; source: string; balance: number; role?: string; members?: number; is_demo?: boolean };
type ApiTxn = { id: string; date: string; description: string; amount: number; category: CategoryKey; account_id: string; source: string; labels?: string[]; author?: string | null };
type ApiBudget = { category: CategoryKey; monthly_limit: number };
type ApiBank = { id: string; provider_name: string; last_synced_at: string | null; accounts: number };

const toAccount = (a: ApiAccount): Account => ({ id: a.id, name: a.name, type: a.type, balance: a.balance, color: a.color, source: a.source === "bank" ? "bank" : "manual", role: a.role === "member" ? "member" : "owner", members: a.members ?? 0, isDemo: !!a.is_demo });
const toBank = (b: ApiBank): Bank => ({ id: b.id, providerName: b.provider_name, lastSyncedAt: b.last_synced_at, accounts: b.accounts });
const toTxn = (t: ApiTxn): Txn => ({ id: t.id, date: t.date, description: t.description, amount: t.amount, category: t.category, accountId: t.account_id, source: t.source === "bank" ? "bank" : "manual", labels: t.labels ?? [], author: t.author ?? null });
const toBudget = (b: ApiBudget): Budget => ({ category: b.category, limit: b.monthly_limit });
type ApiPlan = { id: string; name: string; amount: number; start_date: string; end_date: string; categories: CategoryKey[]; color: string };
const toPlan = (p: ApiPlan): Plan => ({ id: p.id, name: p.name, amount: p.amount, start: p.start_date, end: p.end_date, categories: p.categories, color: p.color });
const fromPlan = (p: Omit<Plan, "id">) => ({ name: p.name, amount: p.amount, start_date: p.start, end_date: p.end, categories: p.categories, color: p.color });
export type ScannedReceipt = { merchant: string; amount: number; date: string | null; category: CategoryKey; currency: string };
export type AccountInput = { name: string; type: string; color: string; openingBalance?: number };

const byDateDesc = (a: Txn, b: Txn) => b.date.localeCompare(a.date);
const round2 = (n: number) => Math.round(n * 100) / 100;

type Status = "loading" | "ready" | "error";

type DataValue = {
  transactions: Txn[];
  accounts: Account[];
  budgets: Budget[];
  plans: Plan[];
  categories: CustomCategory[];
  /** Label, icon and colour for any category key (built-in or your own). */
  cat: (key: CategoryKey) => CategoryInfo;
  expenseKeys: CategoryKey[];
  incomeKeys: CategoryKey[];
  createCategory: (c: Omit<CustomCategory, "key">) => Promise<CustomCategory>;
  updateCategory: (key: string, c: Partial<Omit<CustomCategory, "key" | "kind">>) => Promise<void>;
  deleteCategory: (key: string) => Promise<void>;
  invites: Invite[];
  acceptInvite: (id: string) => Promise<void>;
  declineInvite: (id: string) => Promise<void>;
  listMembers: (accountId: string) => Promise<Member[]>;
  inviteMember: (accountId: string, email: string) => Promise<void>;
  removeMember: (accountId: string, memberId: string) => Promise<void>;
  scanReceipt: (image: { base64: string; mediaType: string }) => Promise<ScannedReceipt>;
  banks: Bank[];
  status: Status;
  error: string | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
  addTransaction: (t: Omit<Txn, "id">) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  updateTransaction: (id: string, changes: { category?: CategoryKey; description?: string; labels?: string[] }) => Promise<number>;
  setBudget: (category: CategoryKey, limit: number) => Promise<void>;
  deleteBudget: (category: CategoryKey) => Promise<void>;
  savePlan: (plan: Omit<Plan, "id">, id?: string) => Promise<void>;
  deletePlan: (id: string) => Promise<void>;
  createAccount: (a: AccountInput) => Promise<void>;
  updateAccount: (id: string, a: Partial<AccountInput>) => Promise<void>;
  removeAccount: (id: string) => Promise<void>;
  exportData: () => Promise<unknown>;
  deleteAllData: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  startWithDemoData: () => Promise<void>;
  removeDemoData: () => Promise<void>;
  startFresh: () => Promise<void>;
  listBankProviders: () => Promise<BankProvider[]>;
  connectBank: (bank: string, country: string) => Promise<void>;
  syncBanks: () => Promise<{ new_transactions: number; failed: string[] }>;
  disconnectBank: (id: string) => Promise<void>;
};

export type BankProvider = { name: string; country: string; logo: string | null; beta: boolean };

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [categories, setCategories] = useState<CustomCategory[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [banks, setBanks] = useState<Bank[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const autoSynced = useRef<string | null>(null);

  const load = useCallback(async (mode: "initial" | "refresh") => {
    if (mode === "initial") setStatus("loading");
    else setRefreshing(true);
    try {
      const [a, t, b, k, p, c, inv] = await Promise.all([
        api<ApiAccount[]>("/accounts"),
        api<ApiTxn[]>("/transactions?limit=500"),
        api<ApiBudget[]>("/budgets"),
        api<ApiBank[]>("/banks"),
        api<ApiPlan[]>("/plans").catch(() => [] as ApiPlan[]), // older backend: no plans yet
        api<CustomCategory[]>("/categories").catch(() => [] as CustomCategory[]),
        api<{ id: string; account_name: string; invited_by: string }[]>("/invites").catch(() => []),
      ]);
      setCategories(c);
      setInvites(inv.map((x) => ({ id: x.id, accountName: x.account_name, invitedBy: x.invited_by })));
      setPlans(p.map(toPlan));
      setAccounts(a.map(toAccount));
      setTransactions(t.map(toTxn));
      setBudgets(b.map(toBudget));
      setBanks(k.map(toBank));
      setError(null);
      setStatus("ready");

      // Once per login: if a bank hasn't synced for 6 hours, quietly fetch new transactions.
      const stale = k.some((b) => !b.last_synced_at || Date.now() - new Date(b.last_synced_at).getTime() > 6 * 3600_000);
      if (mode === "initial" && stale && autoSynced.current !== userId) {
        autoSynced.current = userId ?? null;
        api("/banks/sync", { method: "POST" })
          .then(() => load("refresh"))
          .catch(() => {});
      }
    } catch (e) {
      setError(errorMessage(e));
      if (mode === "initial") setStatus("error");
    } finally {
      setRefreshing(false);
    }
  }, [userId]);

  // Load when someone logs in; clear everything when they log out or switch user.
  useEffect(() => {
    setTransactions([]);
    setAccounts([]);
    setBudgets([]);
    setPlans([]);
    setCategories([]);
    setInvites([]);
    setBanks([]);
    if (userId) load("initial");
  }, [userId, load]);

  const refresh = useCallback(() => load("refresh"), [load]);

  // Optimistic: show it instantly, then confirm with the server (undo if it fails).
  const addTransaction = useCallback(async (t: Omit<Txn, "id">) => {
    const tempId = `temp-${Date.now()}`;
    const shift = (sign: 1 | -1) =>
      setAccounts((prev) => prev.map((a) => (a.id === t.accountId ? { ...a, balance: round2(a.balance + sign * t.amount) } : a)));
    setTransactions((prev) => [{ ...t, id: tempId }, ...prev].sort(byDateDesc));
    shift(1);
    try {
      const saved = await api<ApiTxn>("/transactions", {
        method: "POST",
        body: { date: t.date, description: t.description, amount: t.amount, category: t.category, account_id: t.accountId, labels: t.labels ?? [] },
      });
      setTransactions((prev) => prev.map((x) => (x.id === tempId ? toTxn(saved) : x)));
    } catch (e) {
      setTransactions((prev) => prev.filter((x) => x.id !== tempId));
      shift(-1);
      throw e;
    }
  }, []);

  const deleteTransaction = useCallback(async (id: string) => {
    let removed: Txn | undefined;
    setTransactions((prev) => {
      removed = prev.find((x) => x.id === id);
      return prev.filter((x) => x.id !== id);
    });
    try {
      await api(`/transactions/${id}`, { method: "DELETE" });
      await load("refresh"); // balances change on the server too
    } catch (e) {
      if (removed) setTransactions((prev) => [removed as Txn, ...prev].sort(byDateDesc));
      throw e;
    }
  }, [load]);

  const updateTransaction = useCallback(async (id: string, changes: { category?: CategoryKey; description?: string; labels?: string[] }) => {
    let before: Txn | undefined;
    setTransactions((prev) => prev.map((x) => {
      if (x.id !== id) return x;
      before = x;
      return { ...x, ...changes };
    }));
    try {
      const res = await api<{ applied_to?: number }>(`/transactions/${id}`, { method: "PATCH", body: changes });
      const applied = res?.applied_to ?? 0;
      if (applied > 0) await load("refresh"); // other transactions from this merchant changed too
      return applied;
    } catch (e) {
      if (before) setTransactions((prev) => prev.map((x) => (x.id === id ? (before as Txn) : x)));
      throw e;
    }
  }, [load]);

  const deleteBudget = useCallback(async (category: CategoryKey) => {
    await api(`/budgets/${category}`, { method: "DELETE" });
    setBudgets((prev) => prev.filter((b) => b.category !== category));
  }, []);

  const cat = useMemo(() => makeCategoryLookup(categories), [categories]);
  const expenseKeys = useMemo(() => [
    ...EXPENSE_CATEGORIES.filter((k) => k !== "other"),
    ...categories.filter((c) => c.kind === "expense" && c.mine !== false).map((c) => c.key),
    "other",
  ], [categories]);
  const incomeKeys = useMemo(() => ["income", ...categories.filter((c) => c.kind === "income" && c.mine !== false).map((c) => c.key)], [categories]);

  const createCategory = useCallback(async (c: Omit<CustomCategory, "key">) => {
    const saved = await api<CustomCategory>("/categories", { method: "POST", body: c });
    setCategories((prev) => [...prev, saved]);
    return saved;
  }, []);

  const updateCategory = useCallback(async (key: string, c: Partial<Omit<CustomCategory, "key" | "kind">>) => {
    const saved = await api<CustomCategory>(`/categories/${key}`, { method: "PATCH", body: c });
    setCategories((prev) => prev.map((x) => (x.key === key ? saved : x)));
  }, []);

  const deleteCategory = useCallback(async (key: string) => {
    await api(`/categories/${key}`, { method: "DELETE" });
    setCategories((prev) => prev.filter((x) => x.key !== key));
    await load("refresh"); // its transactions moved to Other; budgets/plans changed
  }, [load]);

  const acceptInvite = useCallback(async (id: string) => {
    await api(`/invites/${id}/accept`, { method: "POST" });
    await load("refresh");
  }, [load]);
  const declineInvite = useCallback(async (id: string) => {
    await api(`/invites/${id}/decline`, { method: "POST" });
    setInvites((prev) => prev.filter((x) => x.id !== id));
  }, []);
  const listMembers = useCallback(async (accountId: string) =>
    (await api<{ id: string; email: string; role: string; status: string; is_me: boolean }[]>(`/accounts/${accountId}/members`))
      .map((m): Member => ({ id: m.id, email: m.email, role: m.role === "owner" ? "owner" : "member", status: m.status === "active" ? "active" : "pending", isMe: m.is_me })), []);
  const inviteMember = useCallback(async (accountId: string, email: string) => {
    await api(`/accounts/${accountId}/members`, { method: "POST", body: { email } });
  }, []);
  const removeMember = useCallback(async (accountId: string, memberId: string) => {
    await api(`/accounts/${accountId}/members/${memberId}`, { method: "DELETE" });
    await load("refresh"); // balances/access may change (e.g. you left)
  }, [load]);

  const scanReceipt = useCallback((image: { base64: string; mediaType: string }) =>
    api<ScannedReceipt>("/receipts/scan", { method: "POST", body: { image_base64: image.base64, media_type: image.mediaType } }), []);

  const savePlan = useCallback(async (plan: Omit<Plan, "id">, id?: string) => {
    const saved = toPlan(await api<ApiPlan>(id ? `/plans/${id}` : "/plans", { method: id ? "PUT" : "POST", body: fromPlan(plan) }));
    setPlans((prev) => [saved, ...prev.filter((x) => x.id !== saved.id)].sort((x, y) => y.start.localeCompare(x.start)));
  }, []);

  const deletePlan = useCallback(async (id: string) => {
    await api(`/plans/${id}`, { method: "DELETE" });
    setPlans((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const createAccount = useCallback(async (a: AccountInput) => {
    const saved = await api<ApiAccount>("/accounts", {
      method: "POST", body: { name: a.name, type: a.type, color: a.color, opening_balance: a.openingBalance ?? 0 },
    });
    setAccounts((prev) => [...prev, toAccount(saved)]);
  }, []);

  const updateAccount = useCallback(async (id: string, a: Partial<AccountInput>) => {
    const saved = await api<ApiAccount>(`/accounts/${id}`, { method: "PATCH", body: { name: a.name, type: a.type, color: a.color } });
    setAccounts((prev) => prev.map((x) => (x.id === id ? toAccount(saved) : x)));
  }, []);

  const removeAccount = useCallback(async (id: string) => {
    await api(`/accounts/${id}`, { method: "DELETE" });
    setAccounts((prev) => prev.filter((x) => x.id !== id));
    setTransactions((prev) => prev.filter((t) => t.accountId !== id));
  }, []);

  const exportData = useCallback(() => api<unknown>("/me/export"), []);

  const deleteAccount = useCallback(async () => {
    await api("/me", { method: "DELETE" });
    await supabase.auth.signOut(); // the login no longer exists; go back to the sign-in screen
  }, []);

  const deleteAllData = useCallback(async () => {
    await api("/me/data", { method: "DELETE" });
    await load("refresh");
  }, [load]);

  const setBudget = useCallback(async (category: CategoryKey, limit: number) => {
    const saved = await api<ApiBudget>(`/budgets/${category}`, { method: "PUT", body: { monthly_limit: limit } });
    setBudgets((prev) => [...prev.filter((b) => b.category !== category), toBudget(saved)]);
  }, []);

  const startWithDemoData = useCallback(async () => {
    await api("/me/demo-data", { method: "POST" });
    await load("refresh");
  }, [load]);

  const removeDemoData = useCallback(async () => {
    await api("/me/demo-data", { method: "DELETE" });
    await load("refresh");
  }, [load]);

  const startFresh = useCallback(async () => {
    await api("/accounts", { method: "POST", body: { name: "Wallet", type: "Cash", color: "#22C55E" } });
    await load("refresh");
  }, [load]);

  /**
   * Opens the bank's own login page (via TrueLayer). Afterwards the backend sends the user back to
   * the Accounts screen with ?bank=connected. On the web this leaves the page; on the phone it opens
   * a secure in-app browser and comes back automatically.
   */
  const listBankProviders = useCallback(() => api<BankProvider[]>("/banks/providers"), []);

  const connectBank = useCallback(async (bank: string, country: string) => {
    const returnTo = Platform.OS === "web" ? `${window.location.origin}/accounts` : Linking.createURL("/accounts");
    const qs = new URLSearchParams({ bank, country, return_to: returnTo }).toString();
    const { auth_url } = await api<{ auth_url: string }>(`/banks/connect?${qs}`);
    if (Platform.OS === "web") {
      window.location.assign(auth_url);
      return;
    }
    await WebBrowser.openAuthSessionAsync(auth_url, returnTo);
    await load("refresh");
  }, [load]);

  const syncBanks = useCallback(async () => {
    const res = await api<{ new_transactions: number; failed: string[] }>("/banks/sync", { method: "POST" });
    await load("refresh");
    return res;
  }, [load]);

  const disconnectBank = useCallback(async (id: string) => {
    await api(`/banks/${id}`, { method: "DELETE" });
    await load("refresh");
  }, [load]);

  return (
    <DataContext.Provider
      value={{
        transactions, accounts, budgets, plans, banks, status, error, refreshing,
        savePlan, deletePlan, createAccount, updateAccount, removeAccount,
        categories, cat, expenseKeys, incomeKeys, createCategory, updateCategory, deleteCategory, scanReceipt,
        invites, acceptInvite, declineInvite, listMembers, inviteMember, removeMember,
        refresh, addTransaction, deleteTransaction, updateTransaction, setBudget, deleteBudget,
        exportData, deleteAllData, deleteAccount, startWithDemoData, removeDemoData, startFresh,
        listBankProviders, connectBank, syncBanks, disconnectBank,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
