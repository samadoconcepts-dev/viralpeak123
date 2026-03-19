import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, ArrowDownLeft, ArrowUpRight, CreditCard, Bitcoin, Clock, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Transaction {
  id: string;
  type: string;
  amount: number;
  method: string;
  status: string;
  description: string;
  reference: string | null;
  created_at: string;
}

const statusIcon: Record<string, React.ReactNode> = {
  completed: <CheckCircle2 className="w-3.5 h-3.5 text-success" />,
  pending: <Clock className="w-3.5 h-3.5 text-warning" />,
  failed: <XCircle className="w-3.5 h-3.5 text-destructive" />,
};

const statusStyle: Record<string, string> = {
  completed: "text-success bg-success/10 border-success/20",
  pending: "text-warning bg-warning/10 border-warning/20",
  failed: "text-destructive bg-destructive/10 border-destructive/20",
};

const depositMethods = [
  { value: "card", icon: CreditCard, label: "Credit Card", desc: "Visa, Mastercard" },
  { value: "crypto", icon: Bitcoin, label: "Crypto", desc: "BTC, ETH, USDT" },
  { value: "bank", icon: Wallet, label: "Bank Transfer", desc: "Local bank" },
];

export default function DashboardWallet() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const [totalDeposited, setTotalDeposited] = useState(0);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositMethod, setDepositMethod] = useState("card");
  const [depositing, setDepositing] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;

    // Load transactions
    const { data: txns } = await (supabase as any)
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (txns) {
      setTransactions(txns as Transaction[]);

      const deposits = txns
        .filter((t: any) => t.type === "deposit" && t.status === "completed")
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

      const spent = txns
        .filter((t: any) => t.type === "spend" && t.status === "completed")
        .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount)), 0);

      setTotalDeposited(deposits);
      setTotalSpent(spent);
      setBalance(deposits - spent);
    }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!user || isNaN(amount) || amount <= 0) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }

    setDepositing(true);
    const { error } = await (supabase as any).from("transactions").insert({
      user_id: user.id,
      type: "deposit",
      amount,
      method: depositMethod,
      status: "completed",
      description: `Deposit via ${depositMethod}`,
      reference: `DEP-${Date.now()}`,
    });
    setDepositing(false);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Deposit successful!", description: `$${amount.toFixed(2)} added to your wallet.` });
      setDepositAmount("");
      setDialogOpen(false);
      loadData();
    }
  };

  return (
    <DashboardLayout title="Wallet">
      {/* Balance Cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Card className="dash-card sm:col-span-2">
          <CardContent className="p-6">
            <p className="text-xs text-muted-foreground mb-1">Available Balance</p>
            <p className="text-3xl font-heading font-bold text-foreground">${balance.toFixed(2)}</p>
            <div className="flex gap-2 mt-4">
              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><ArrowDownLeft className="w-3.5 h-3.5" /> Deposit</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-heading">Deposit Funds</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-2">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Amount (USD)</label>
                      <Input
                        type="number"
                        placeholder="50.00"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        min={1}
                        step={0.01}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Payment Method</label>
                      <Select value={depositMethod} onValueChange={setDepositMethod}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {depositMethods.map((m) => (
                            <SelectItem key={m.value} value={m.value}>{m.label} — {m.desc}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex gap-2">
                      {[10, 25, 50, 100].map((preset) => (
                        <Button
                          key={preset}
                          size="sm"
                          variant="outline"
                          className="flex-1 text-xs"
                          onClick={() => setDepositAmount(String(preset))}
                        >
                          ${preset}
                        </Button>
                      ))}
                    </div>
                    <Button onClick={handleDeposit} disabled={depositing} className="w-full">
                      {depositing ? "Processing..." : `Deposit $${parseFloat(depositAmount || "0").toFixed(2)}`}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Button size="sm" variant="outline" className="gap-1.5" disabled>
                <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="dash-card">
            <CardContent className="p-4">
              <p className="text-[10px] text-muted-foreground mb-0.5">Total Deposited</p>
              <p className="text-lg font-heading font-bold text-success">${totalDeposited.toFixed(2)}</p>
            </CardContent>
          </Card>
          <Card className="dash-card">
            <CardContent className="p-4">
              <p className="text-[10px] text-muted-foreground mb-0.5">Total Spent</p>
              <p className="text-lg font-heading font-bold text-foreground">${totalSpent.toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Deposit Methods */}
      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Quick Deposit</CardTitle></CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-3">
            {depositMethods.map((m) => (
              <button
                key={m.value}
                onClick={() => { setDepositMethod(m.value); setDialogOpen(true); }}
                className="p-4 rounded-lg border border-border bg-muted/30 hover:border-primary/30 transition-colors text-left"
              >
                <m.icon className="w-5 h-5 text-primary mb-2" />
                <p className="text-sm font-medium">{m.label}</p>
                <p className="text-[10px] text-muted-foreground">{m.desc}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Transaction History</CardTitle></CardHeader>
        <CardContent className="p-0">
          {transactions.length === 0 ? (
            <div className="text-center py-10">
              <Wallet className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No transactions yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Make your first deposit to get started</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {transactions.map((tx, i) => (
                <motion.div
                  key={tx.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      {tx.type === "deposit" ? (
                        <ArrowDownLeft className="w-3.5 h-3.5 text-success" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-destructive" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{tx.description}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] text-muted-foreground capitalize">{tx.method}</span>
                        {tx.reference && (
                          <>
                            <span className="text-[10px] text-muted-foreground">·</span>
                            <span className="text-[10px] text-muted-foreground font-mono">{tx.reference}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-sm font-semibold ${tx.type === "deposit" ? "text-success" : "text-foreground"}`}>
                      {tx.type === "deposit" ? "+" : "-"}${Math.abs(Number(tx.amount)).toFixed(2)}
                    </span>
                    <Badge variant="outline" className={`text-[9px] ${statusStyle[tx.status] || ""}`}>
                      {statusIcon[tx.status]} {tx.status}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground hidden sm:block">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
