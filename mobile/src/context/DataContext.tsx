import React, { createContext, useCallback, useContext, useState } from "react";
import type { Account, Budget, Txn } from "@/data/types";
import { generateTransactions, MOCK_ACCOUNTS, MOCK_BUDGETS } from "@/data/mock";

// Temporary in-memory store. In Step 7 this will load from / save to the FastAPI backend.
type DataValue = {
  transactions: Txn[];
  accounts: Account[];
  budgets: Budget[];
  addTransaction: (t: Omit<Txn, "id">) => void;
};

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [transactions, setTransactions] = useState<Txn[]>(() => generateTransactions());
  const [accounts, setAccounts] = useState<Account[]>(MOCK_ACCOUNTS);
  const [budgets] = useState<Budget[]>(MOCK_BUDGETS);

  const addTransaction = useCallback((t: Omit<Txn, "id">) => {
    const txn: Txn = { ...t, id: `u${Date.now()}` };
    setTransactions((prev) => [txn, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    setAccounts((prev) =>
      prev.map((a) => (a.id === t.accountId ? { ...a, balance: Math.round((a.balance + t.amount) * 100) / 100 } : a)),
    );
  }, []);

  return (
    <DataContext.Provider value={{ transactions, accounts, budgets, addTransaction }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}
