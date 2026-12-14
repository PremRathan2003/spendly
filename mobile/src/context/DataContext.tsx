import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Account, Budget, CategoryKey, Txn } from "@/data/types";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "./AuthContext";

// Shapes returned by the FastAPI backend (snake_case)
type ApiAccount = { id: string; name: string; type: string; color: string; source: string; balance: number };
type ApiTxn = { id: string; date: string; description: string; amount: number; category: CategoryKey; account_id: string; source: string };
type ApiBudget = { category: CategoryKey; monthly_limit: number };

const toAccount = (a: ApiAccount): Account => ({ id: a.id, name: a.name, type: a.type, balance: a.balance, color: a.color });
const toTxn = (t: ApiTxn): Txn => ({ id: t.id, date: t.date, description: t.description, amount: t.amount, category: t.category, accountId: t.account_id });
const toBudget = (b: ApiBudget): Budget => ({ category: b.category, limit: b.monthly_limit });
const byDateDesc = (a: Txn, b: Txn) => b.date.localeCompare(a.date);
const round2 = (n: number) => Math.round(n * 100) / 100;

type Status = "loading" | "ready" | "error";

type DataValue = {
  transactions: Txn[];
  accounts: Account[];
  budgets: Budget[];
  status: Status;
  error: string | null;
  refreshing: boolean;
  refresh: () => Promise<void>;
  addTransaction: (t: Omit<Txn, "id">) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  setBudget: (category: CategoryKey, limit: number) => Promise<void>;
  startWithDemoData: () => Promise<void>;
  startFresh: () => Promise<void>;
};

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [transactions, setTransactions] = useState<Txn[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (mode: "initial" | "refresh") => {
    if (mode === "initial") setStatus("loading");
    else setRefreshing(true);
    try {
      const [a, t, b] = await Promise.all([
        api<ApiAccount[]>("/accounts"),
        api<ApiTxn[]>("/transactions?limit=500"),
        api<ApiBudget[]>("/budgets"),
      ]);
      setAccounts(a.map(toAccount));
      setTransactions(t.map(toTxn));
      setBudgets(b.map(toBudget));
      setError(null);
      setStatus("ready");
    } catch (e) {
      setError(errorMessage(e));
      if (mode === "initial") setStatus("error");
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Load when someone logs in; clear everything when they log out or switch user.
  useEffect(() => {
    setTransactions([]);
    setAccounts([]);
    setBudgets([]);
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
        body: { date: t.date, description: t.description, amount: t.amount, category: t.category, account_id: t.accountId },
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

  const setBudget = useCallback(async (category: CategoryKey, limit: number) => {
    const saved = await api<ApiBudget>(`/budgets/${category}`, { method: "PUT", body: { monthly_limit: limit } });
    setBudgets((prev) => [...prev.filter((b) => b.category !== category), toBudget(saved)]);
  }, []);

  const startWithDemoData = useCallback(async () => {
    await api("/me/demo-data", { method: "POST" });
    await load("refresh");
  }, [load]);

  const startFresh = useCallback(async () => {
    await api("/accounts", { method: "POST", body: { name: "Wallet", type: "Cash", color: "#22C55E" } });
    await load("refresh");
  }, [load]);

  return (
    <DataContext.Provider
      value={{
        transactions, accounts, budgets, status, error, refreshing,
        refresh, addTransaction, deleteTransaction, setBudget, startWithDemoData, startFresh,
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
