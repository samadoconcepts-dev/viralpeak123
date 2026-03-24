import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface WalletContextType {
  balance: number;
  totalDeposited: number;
  totalSpent: number;
  loading: boolean;
  refresh: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType>({
  balance: 0,
  totalDeposited: 0,
  totalSpent: 0,
  loading: true,
  refresh: async () => {},
});

export const useWallet = () => useContext(WalletContext);

export const WalletProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [totalDeposited, setTotalDeposited] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setBalance(0);
      setTotalDeposited(0);
      setTotalSpent(0);
      setLoading(false);
      return;
    }

    const { data: txns } = await (supabase as any)
      .from("transactions")
      .select("*")
      .eq("user_id", user.id);

    if (txns) {
      const deposits = txns
        .filter((t: any) => t.type === "deposit" && t.status === "completed")
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

      const spent = txns
        .filter((t: any) => (t.type === "spend" || t.type === "withdraw") && t.status === "completed")
        .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount)), 0);

      // Also count pending withdrawals as "spent" to prevent double-spending
      const pendingWithdrawals = txns
        .filter((t: any) => t.type === "withdraw" && t.status === "pending")
        .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount)), 0);

      setTotalDeposited(deposits);
      setTotalSpent(spent);
      setBalance(deposits - spent - pendingWithdrawals);
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { refresh(); }, [refresh]);

  // Realtime subscription for transactions
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("wallet-transactions")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` },
        () => { refresh(); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user, refresh]);

  return (
    <WalletContext.Provider value={{ balance, totalDeposited, totalSpent, loading, refresh }}>
      {children}
    </WalletContext.Provider>
  );
};
