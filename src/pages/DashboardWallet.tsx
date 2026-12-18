import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, ArrowDownLeft, ArrowUpRight, CreditCard, Bitcoin, Clock, CheckCircle2, XCircle, Shield, Loader2, Banknote, Copy, ArrowLeft } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type CoinOption = { code: string; coin: string; network: string };

// Popular NOWPayments pay currencies (code = coin + network ticker)
const COIN_OPTIONS: CoinOption[] = [
  { code: "usdttrc20", coin: "USDT", network: "Tron (TRC20)" },
  { code: "usdterc20", coin: "USDT", network: "Ethereum (ERC20)" },
  { code: "usdtbsc", coin: "USDT", network: "BNB Smart Chain (BEP20)" },
  { code: "usdtsol", coin: "USDT", network: "Solana" },
  { code: "usdcbsc", coin: "USDC", network: "BNB Smart Chain (BEP20)" },
  { code: "usdc", coin: "USDC", network: "Ethereum (ERC20)" },
  { code: "usdcsol", coin: "USDC", network: "Solana" },
  { code: "btc", coin: "BTC", network: "Bitcoin" },
  { code: "eth", coin: "ETH", network: "Ethereum" },
  { code: "ethbase", coin: "ETH", network: "Base" },
  { code: "bnbbsc", coin: "BNB", network: "BNB Smart Chain (BEP20)" },
  { code: "trx", coin: "TRX", network: "Tron" },
  { code: "sol", coin: "SOL", network: "Solana" },
  { code: "ltc", coin: "LTC", network: "Litecoin" },
  { code: "doge", coin: "DOGE", network: "Dogecoin" },
  { code: "ton", coin: "TON", network: "TON" },
];

interface CryptoPayment {
  payment_id: string;
  order_id: string;
  pay_address: string;
  pay_amount: number;
  pay_currency: string;
  network: string | null;
  payin_extra_id: string | null;
  amount_usd: number;
  amount_ngn: number;
}

const PAYSTACK_PUBLIC_KEY = "pk_live_be66bbbba214c5f9b22d736a84b2ec5c7c6cab98";

// Fallback floor (~$2) used until the live coin minimum loads
const MIN_CRYPTO_NGN = 3200;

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

function usePaystackScript() {
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    if (document.getElementById("paystack-script")) {
      setLoaded(true);
      return;
    }
    const script = document.createElement("script");
    script.id = "paystack-script";
    script.src = "https://js.paystack.co/v1/inline.js";
    script.async = true;
    script.onload = () => setLoaded(true);
    document.head.appendChild(script);
  }, []);
  return loaded;
}

export default function DashboardWallet() {
  const { user } = useAuth();
  const { balance, totalDeposited, totalSpent, refresh: refreshWallet } = useWallet();
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositing, setDepositing] = useState(false);
  const [cryptoLoading, setCryptoLoading] = useState(false);
  const [cryptoMode, setCryptoMode] = useState(false);
  const [payCurrency, setPayCurrency] = useState("usdttrc20");
  const [availableCoins, setAvailableCoins] = useState<string[] | null>(null);
  const [cryptoPayment, setCryptoPayment] = useState<CryptoPayment | null>(null);
  const [cryptoStatus, setCryptoStatus] = useState("waiting");
  const [usdRate, setUsdRate] = useState<number | null>(null);
  const [coinMinNgn, setCoinMinNgn] = useState<number | null>(null);
  const [coinMinUsd, setCoinMinUsd] = useState<number | null>(null);
  const [minLoading, setMinLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawBank, setWithdrawBank] = useState("");
  const [withdrawAccount, setWithdrawAccount] = useState("");
  const [withdrawNote, setWithdrawNote] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const paystackLoaded = usePaystackScript();

  const loadTransactions = useCallback(async () => {
    if (!user) return;
    const { data: txns } = await (supabase as any)
      .from("transactions")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (txns) setTransactions(txns as Transaction[]);
  }, [user]);

  useEffect(() => { loadTransactions(); }, [loadTransactions]);

  // Silent safety net: re-check any of this user's pending card deposits with the
  // payment provider on the server, so a closed tab or missed callback still settles.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    const notify = (data: any) => {
      if (cancelled || !data?.credited) return;
      toast({
        title: "Payment confirmed",
        description: `${data.credited} previous payment${data.credited > 1 ? "s were" : " was"} verified and added to your wallet.`,
      });
      loadTransactions();
      refreshWallet();
    };
    Promise.all([
      supabase.functions.invoke("paystack-payment", { body: { action: "reconcile" } }),
      supabase.functions.invoke("nowpayments-payment", { body: { action: "reconcile" } }),
    ])
      .then((results) => results.forEach(({ data }: any) => notify(data)))
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user, loadTransactions, refreshWallet]);



  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel("wallet-page-txns")
      .on("postgres_changes", { event: "*", schema: "public", table: "transactions", filter: `user_id=eq.${user.id}` }, () => {
        loadTransactions();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, loadTransactions]);

  const handlePaystackDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!user || isNaN(amount) || amount < 100) {
      toast({ title: "Minimum deposit is ₦100", variant: "destructive" });
      return;
    }
    if (!paystackLoaded) {
      toast({ title: "Payment system loading, please wait...", variant: "destructive" });
      return;
    }
    setDepositing(true);
    try {
      const { data, error } = await supabase.functions.invoke("paystack-payment", {
        body: {
          action: "initialize",
          amount: Math.round(amount * 100),
          email: user.email,
          callback_url: window.location.href,
        },
      });
      if (error || data?.error) {
        throw new Error(data?.error || error?.message || "Failed to initialize payment");
      }
      setDialogOpen(false);
      const handler = (window as any).PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: user.email,
        amount: Math.round(amount * 100),
        currency: "NGN",
        ref: data.reference,
        onClose: () => {
          setDepositing(false);
          toast({ title: "Payment cancelled", description: "You closed the payment window." });
          loadTransactions();
        },
        callback: (response: { reference: string }) => {
          supabase.functions.invoke("paystack-payment", {
            body: { action: "verify", reference: response.reference },
          }).then(({ data: verifyData, error: verifyError }) => {
            if (verifyError || verifyData?.error) {
              toast({ title: "Verification failed", description: verifyData?.error || verifyError?.message, variant: "destructive" });
            } else if (verifyData.status === "success") {
              toast({
                title: "Payment successful! 🎉",
                description: `${formatNaira(verifyData.amount)} has been added to your wallet.`,
              });
            } else {
              toast({ title: "Payment not completed", description: `Status: ${verifyData.status}`, variant: "destructive" });
            }
          }).catch((err: any) => {
            toast({ title: "Verification failed", description: err.message, variant: "destructive" });
          }).finally(() => {
            setDepositing(false);
            setDepositAmount("");
            loadTransactions();
            refreshWallet();
          });
        },
      });
      handler.openIframe();
    } catch (err: any) {
      setDepositing(false);
      toast({ title: "Payment error", description: err.message, variant: "destructive" });
    }
  };

  // Load merchant-enabled coins once the crypto tab is opened
  useEffect(() => {
    if (!cryptoMode || availableCoins !== null) return;
    supabase.functions
      .invoke("nowpayments-payment", { body: { action: "currencies" } })
      .then(({ data }) => setAvailableCoins(Array.isArray(data?.currencies) ? data.currencies : []))
      .catch(() => setAvailableCoins([]));
  }, [cryptoMode, availableCoins]);

  const coinChoices = (availableCoins && availableCoins.length
    ? COIN_OPTIONS.filter((c) => availableCoins.includes(c.code))
    : COIN_OPTIONS);

  // Live USD rate + the real provider minimum for the selected coin
  useEffect(() => {
    if (!cryptoMode || cryptoPayment) return;
    let cancelled = false;
    setMinLoading(true);
    setCoinMinUsd(null);
    setCoinMinNgn(null);
    supabase.functions
      .invoke("nowpayments-payment", { body: { action: "estimate", pay_currency: payCurrency } })
      .then(({ data, error }) => {
        if (cancelled || error || !data || data.error) return;
        if (data.usd_to_ngn) setUsdRate(Number(data.usd_to_ngn));
        setCoinMinUsd(data.min_amount_usd ?? null);
        setCoinMinNgn(data.min_amount_ngn ?? null);
      })
      .catch(() => { /* keep previous values */ })
      .finally(() => { if (!cancelled) setMinLoading(false); });
    return () => { cancelled = true; };
  }, [cryptoMode, payCurrency, cryptoPayment]);

  const minNgn = coinMinNgn ?? MIN_CRYPTO_NGN;
  // Presets scale off the coin minimum so every option is actually payable
  const cryptoPresets = [1, 2, 5, 10].map((m) => Math.ceil((minNgn * m) / 500) * 500);

  const handleCryptoDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!user || isNaN(amount) || amount < minNgn) {
      toast({
        title: `Minimum for this coin is ${formatNaira(minNgn, 0)}`,
        description: coinMinUsd ? `About $${coinMinUsd.toFixed(2)} at today's rate.` : undefined,
        variant: "destructive",
      });
      return;
    }
    setCryptoLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("nowpayments-payment", {
        body: { action: "create_payment", amount, pay_currency: payCurrency },
      });
      if (error || data?.error) {
        let detail = data?.error as string | undefined;
        const ctx: any = (error as any)?.context;
        if (!detail && ctx?.json) {
          try { detail = (await ctx.json())?.error; } catch { /* ignore */ }
        }
        throw new Error(detail || error?.message || "Could not start crypto payment");
      }
      setCryptoPayment(data as CryptoPayment);
      setCryptoStatus("waiting");
      loadTransactions();
    } catch (err: any) {
      toast({ title: "Crypto payment error", description: err.message, variant: "destructive" });
    } finally {
      setCryptoLoading(false);
    }
  };

  // Poll payment status while an address is displayed
  useEffect(() => {
    if (!cryptoPayment) return;
    let stop = false;
    const tick = async () => {
      const { data } = await supabase.functions.invoke("nowpayments-payment", {
        body: { action: "payment_status", payment_id: cryptoPayment.payment_id },
      });
      if (stop || !data?.payment_status) return;
      setCryptoStatus(data.payment_status);
      if (data.payment_status === "finished" || data.payment_status === "confirmed") {
        toast({ title: "Crypto payment received 🎉", description: `${formatNaira(cryptoPayment.amount_ngn)} credited to your wallet.` });
        refreshWallet();
        loadTransactions();
        stop = true;
      }
    };
    const id = setInterval(tick, 15000);
    tick();
    return () => { stop = true; clearInterval(id); };
  }, [cryptoPayment, toast, refreshWallet, loadTransactions]);

  const copyText = (value: string, label: string) => {
    navigator.clipboard.writeText(value);
    toast({ title: `${label} copied` });
  };

  const resetCrypto = () => {
    setCryptoPayment(null);
    setCryptoMode(false);
    setCryptoStatus("waiting");
  };

  const handleWithdraw = async () => {
    const amount = parseFloat(withdrawAmount);
    const MIN_WITHDRAW = 16000; // ₦16,000 (~$10)
    if (!user || isNaN(amount) || amount < MIN_WITHDRAW) {
      toast({ title: `Minimum withdrawal is ${formatNaira(MIN_WITHDRAW, 0)}`, variant: "destructive" });
      return;
    }
    if (amount > balance) {
      toast({ title: "Insufficient balance", variant: "destructive" });
      return;
    }
    if (!withdrawBank.trim() || !withdrawAccount.trim()) {
      toast({ title: "Please enter bank name and account number", variant: "destructive" });
      return;
    }
    setWithdrawing(true);
    try {
      const { data, error } = await supabase.functions.invoke("wallet-operations", {
        body: {
          action: "withdraw",
          amount,
          bank: withdrawBank.trim(),
          account: withdrawAccount.trim(),
          note: withdrawNote.trim(),
        },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast({ title: "Withdrawal request submitted", description: `${formatNaira(amount)} will be sent to your account within 24 hours.` });
      setWithdrawOpen(false);
      setWithdrawAmount("");
      setWithdrawBank("");
      setWithdrawAccount("");
      setWithdrawNote("");
      loadTransactions();
      refreshWallet();
    } catch (err: any) {
      toast({ title: "Withdrawal failed", description: err.message, variant: "destructive" });
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <DashboardLayout title="Wallet">
      {/* Balance Cards */}
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Card className="dash-card sm:col-span-2">
          <CardContent className="p-6">
            <p className="text-xs text-muted-foreground mb-1">Available Balance</p>
            <p className="text-3xl font-heading font-bold text-foreground">{formatNaira(balance)}</p>
            <div className="flex gap-2 mt-4">
              <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) resetCrypto(); }}>
                <DialogTrigger asChild>
                  <Button size="sm" className="gap-1.5"><ArrowDownLeft className="w-3.5 h-3.5" /> Deposit</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="font-heading">
                      {cryptoPayment ? "Send Crypto Payment" : cryptoMode ? "Deposit with Crypto" : "Deposit Funds"}
                    </DialogTitle>
                  </DialogHeader>

                  {cryptoPayment ? (
                    <div className="space-y-4 mt-2">
                      <div className="rounded-lg border border-border bg-muted/30 p-3 text-center">
                        <p className="text-[11px] text-muted-foreground">Send exactly</p>
                        <div className="flex items-center justify-center gap-2 mt-1">
                          <p className="text-2xl font-heading font-bold text-primary break-all">
                            {cryptoPayment.pay_amount} {cryptoPayment.pay_currency}
                          </p>
                          <Button size="icon" variant="ghost" className="h-7 w-7"
                            onClick={() => copyText(String(cryptoPayment.pay_amount), "Amount")}>
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          ≈ ${cryptoPayment.amount_usd} · {formatNaira(cryptoPayment.amount_ngn)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Network: <span className="text-foreground font-medium">
                            {COIN_OPTIONS.find((c) => c.code === payCurrency)?.network || cryptoPayment.network || cryptoPayment.pay_currency}
                          </span>
                        </p>
                      </div>

                      <div className="flex justify-center">
                        <div className="rounded-lg bg-white p-3">
                          <QRCodeSVG value={cryptoPayment.pay_address} size={148} />
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-muted-foreground mb-1.5 block">Wallet address</label>
                        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 p-2">
                          <code className="text-[11px] break-all flex-1 text-foreground">{cryptoPayment.pay_address}</code>
                          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0"
                            onClick={() => copyText(cryptoPayment.pay_address, "Address")}>
                            <Copy className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      {cryptoPayment.payin_extra_id && (
                        <div>
                          <label className="text-xs text-muted-foreground mb-1.5 block">Memo / Tag (required)</label>
                          <div className="flex items-center gap-2 rounded-md border border-warning/40 bg-warning/10 p-2">
                            <code className="text-[11px] break-all flex-1">{cryptoPayment.payin_extra_id}</code>
                            <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0"
                            onClick={() => {
                              if (cryptoPayment.payin_extra_id) copyText(cryptoPayment.payin_extra_id, "Memo");
                            }}>
                              <Copy className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-2 text-xs">
                        {cryptoStatus === "finished" || cryptoStatus === "confirmed" ? (
                          <><CheckCircle2 className="w-4 h-4 text-success" /> Payment confirmed, wallet credited</>
                        ) : (
                          <><Loader2 className="w-3.5 h-3.5 animate-spin text-warning" />
                            <span className="text-muted-foreground">Waiting for payment ({cryptoStatus})</span></>
                        )}
                      </div>

                      <p className="text-[10px] text-muted-foreground text-center">
                        Send only {cryptoPayment.pay_currency} on the network shown above. Sending another coin or network will lose the funds. Your wallet is credited automatically after network confirmation.
                      </p>

                      <Button variant="outline" className="w-full gap-2" onClick={resetCrypto}>
                        <ArrowLeft className="w-4 h-4" /> Make another deposit
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4 mt-2">
                      <div>
                        <label className="text-xs text-muted-foreground mb-1.5 block">Amount (NGN)</label>
                        <Input
                          type="number"
                          placeholder="1000"
                          value={depositAmount}
                          onChange={(e) => setDepositAmount(e.target.value)}
                          min={100}
                          step={1}
                        />
                      </div>
                      <div className="flex gap-2">
                        {(cryptoMode ? cryptoPresets : [500, 1000, 2000, 5000]).map((preset) => (
                          <Button
                            key={preset}
                            size="sm"
                            variant="outline"
                            className="flex-1 text-xs"
                            onClick={() => setDepositAmount(String(preset))}
                          >
                            {formatNaira(preset, 0)}
                          </Button>
                        ))}
                      </div>

                      {cryptoMode ? (
                        <>
                          <div className="rounded-lg border border-border bg-muted/30 px-3 py-2 space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">Today's rate</span>
                              <span className="font-semibold text-primary">
                                {usdRate ? `$1 = ${formatNaira(usdRate, 0)}` : "Loading..."}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-muted-foreground">Minimum for this coin</span>
                              <span className="font-medium text-foreground">
                                {minLoading ? "Checking..." : `${formatNaira(minNgn, 0)}${coinMinUsd ? ` (~$${coinMinUsd.toFixed(2)})` : ""}`}
                              </span>
                            </div>
                            {depositAmount && usdRate ? (
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="text-muted-foreground">You will send</span>
                                <span className="font-medium text-foreground">
                                  ≈ ${(parseFloat(depositAmount || "0") / usdRate).toFixed(2)}
                                </span>
                              </div>
                            ) : null}
                          </div>
                          <div>
                            <label className="text-xs text-muted-foreground mb-1.5 block">Coin and network</label>
                            <Select value={payCurrency} onValueChange={setPayCurrency}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select coin" />
                              </SelectTrigger>
                              <SelectContent className="max-h-[50vh]">
                                {coinChoices.map((c) => (
                                  <SelectItem key={c.code} value={c.code}>
                                    {c.coin} · {c.network}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <Button onClick={handleCryptoDeposit} disabled={cryptoLoading} className="w-full gap-2">
                            {cryptoLoading ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Generating address...</>
                            ) : (
                              <><Bitcoin className="w-4 h-4" /> Get payment address</>
                            )}
                          </Button>
                          <Button variant="ghost" className="w-full gap-2 text-xs" onClick={() => setCryptoMode(false)}>
                            <ArrowLeft className="w-3.5 h-3.5" /> Back to card payment
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            onClick={handlePaystackDeposit}
                            disabled={depositing || !paystackLoaded}
                            className="w-full gap-2"
                          >
                            {depositing ? (
                              <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                            ) : (
                              <><CreditCard className="w-4 h-4" /> Pay {formatNaira(parseFloat(depositAmount || "0"), 0)} with Paystack</>
                            )}
                          </Button>
                          <div className="relative py-1">
                            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border" /></div>
                            <span className="relative mx-auto block w-fit bg-background px-2 text-[10px] uppercase tracking-wider text-muted-foreground">or</span>
                          </div>
                          <Button onClick={() => setCryptoMode(true)} variant="outline" className="w-full gap-2">
                            <Bitcoin className="w-4 h-4" /> Pay with Crypto (BTC, USDT, ETH...)
                          </Button>
                        </>
                      )}

                      <div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
                        <Shield className="w-3 h-3" />
                        Secured by Paystack and NOWPayments · Card, Bank, USSD, Crypto
                      </div>
                    </div>
                  )}
                </DialogContent>
              </Dialog>

              <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
                <DialogTrigger asChild>
                  <Button size="sm" variant="outline" className="gap-1.5">
                    <ArrowUpRight className="w-3.5 h-3.5" /> Withdraw
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-heading">Withdraw Funds</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-2">
                    <p className="text-xs text-muted-foreground">Available: <span className="font-semibold text-foreground">{formatNaira(balance)}</span></p>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Amount (NGN)</label>
                      <Input
                        type="number"
                        placeholder="16000"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        min={16000}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Bank Name</label>
                      <Input
                        placeholder="e.g. GTBank, Access Bank"
                        value={withdrawBank}
                        onChange={(e) => setWithdrawBank(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Account Number</label>
                      <Input
                        placeholder="0123456789"
                        value={withdrawAccount}
                        onChange={(e) => setWithdrawAccount(e.target.value)}
                        maxLength={10}
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1.5 block">Note (optional)</label>
                      <Textarea
                        placeholder="Account name or additional info"
                        value={withdrawNote}
                        onChange={(e) => setWithdrawNote(e.target.value)}
                        rows={2}
                      />
                    </div>
                    <Button
                      onClick={handleWithdraw}
                      disabled={withdrawing}
                      className="w-full gap-2"
                      variant="outline"
                    >
                      {withdrawing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
                      ) : (
                        <><Banknote className="w-4 h-4" /> Request Withdrawal</>
                      )}
                    </Button>
                    <p className="text-[10px] text-muted-foreground text-center">
                      Minimum ₦16,000 · Processed within 24 hours · Bank transfer only
                    </p>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-4">
          <Card className="dash-card">
            <CardContent className="p-4">
              <p className="text-[10px] text-muted-foreground mb-0.5">Total Deposited</p>
              <p className="text-lg font-heading font-bold text-success">{formatNaira(totalDeposited)}</p>
            </CardContent>
          </Card>
          <Card className="dash-card">
            <CardContent className="p-4">
              <p className="text-[10px] text-muted-foreground mb-0.5">Total Spent</p>
              <p className="text-lg font-heading font-bold text-foreground">{formatNaira(totalSpent)}</p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Deposit Methods */}
      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Quick Deposit</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { icon: CreditCard, label: "Card Payment", desc: "Visa, Mastercard, Verve", amount: "1000" },
              { icon: Wallet, label: "Bank Transfer", desc: "Direct bank payment", amount: "2000" },
              { icon: Bitcoin, label: "USSD / Mobile", desc: "USSD, Mobile Money", amount: "5000" },
            ].map((m) => (
              <button
                key={m.label}
                onClick={() => { setDepositAmount(m.amount); setDialogOpen(true); }}
                className="p-4 rounded-lg border border-border bg-muted/30 hover:border-primary/30 transition-colors text-left"
              >
                <m.icon className="w-5 h-5 text-primary mb-2" />
                <p className="text-sm font-medium">{m.label}</p>
                <p className="text-[10px] text-muted-foreground">{m.desc}</p>
              </button>
            ))}
            <button
              onClick={() => {
                resetCrypto();
                setCryptoMode(true);
                setDepositAmount(String(MIN_CRYPTO_NGN));
                setDialogOpen(true);
              }}
              className="p-4 rounded-lg border border-border bg-muted/30 hover:border-primary/30 transition-colors text-left"
            >
              <Bitcoin className="w-5 h-5 text-primary mb-2" />
              <p className="text-sm font-medium">Crypto Payment</p>
              <p className="text-[10px] text-muted-foreground">USDT, BTC, ETH · live NGN rate</p>
            </button>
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
                  className="flex items-center justify-between p-3 sm:p-4 hover:bg-muted/30 transition-colors gap-2"
                >
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                    <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      {tx.type === "deposit" ? (
                        <ArrowDownLeft className="w-3.5 h-3.5 text-success" />
                      ) : tx.type === "withdraw" ? (
                        <Banknote className="w-3.5 h-3.5 text-warning" />
                      ) : (
                        <ArrowUpRight className="w-3.5 h-3.5 text-destructive" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium break-words">{tx.description}</p>
                      <p className="text-[10px] text-muted-foreground break-all">
                        <span className="capitalize">{tx.method}</span>
                        {tx.reference && <> · <span className="font-mono">{tx.reference}</span></>}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={`text-sm font-semibold ${tx.type === "deposit" ? "text-success" : "text-foreground"}`}>
                      {tx.type === "deposit" ? "+" : "-"}{formatNaira(Math.abs(Number(tx.amount)))}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className={`text-[9px] px-1.5 ${statusStyle[tx.status] || ""}`}>
                        {statusIcon[tx.status]} {tx.status}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground hidden sm:block">
                        {new Date(tx.created_at).toLocaleDateString()}
                      </span>
                    </div>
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
