import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { KeyRound, Copy, RefreshCw, X, CheckCircle2, Wallet } from "lucide-react";
import { callOtpget, formatPkr, parseBalance } from "@/lib/otpget";

interface Country { id: string; name: string }
interface ActiveOrder {
  id: string;
  phone: string;
  service: string;
  country: string;
  createdAt: number;
  code?: string;
  status: "waiting" | "received" | "cancelled" | "completed";
}

export default function SocialBoostOtpNumbers() {
  const [balance, setBalance] = useState<number | null>(null);
  const [countries, setCountries] = useState<Country[]>([]);
  const [country, setCountry] = useState<string>("");
  const [services, setServices] = useState<Record<string, string>>({});
  const [service, setService] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingServices, setLoadingServices] = useState(false);
  const [buying, setBuying] = useState(false);
  const [orders, setOrders] = useState<ActiveOrder[]>([]);
  const pollRef = useRef<number | null>(null);

  const refreshBalance = async () => {
    try {
      const r = await callOtpget<string>("sms", "getBalance");
      setBalance(parseBalance(String(r.data)));
    } catch {
      setBalance(0);
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshBalance();
      try {
        const r = await callOtpget<Record<string, Country[]>>("sms", "getCountries", { type: 1 });
        const list = (r.data?.["1"] ?? []).slice().sort((a, b) => a.name.localeCompare(b.name));
        setCountries(list);
        if (list[0]) setCountry(list[0].id);
      } catch (e) {
        toast({ title: "Failed to load countries", description: String(e), variant: "destructive" });
      }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!country) return;
    (async () => {
      setLoadingServices(true);
      setService("");
      try {
        const r = await callOtpget<Record<string, string>>("sms", "getServices", { country, type: 1 });
        setServices(r.data && typeof r.data === "object" ? r.data : {});
      } catch (e) {
        toast({ title: "Failed to load services", description: String(e), variant: "destructive" });
      }
      setLoadingServices(false);
    })();
  }, [country]);

  // Poll waiting orders every 8s
  useEffect(() => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    if (orders.some((o) => o.status === "waiting")) {
      pollRef.current = window.setInterval(pollOrders, 8000);
    }
    return () => { if (pollRef.current) window.clearInterval(pollRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.map((o) => `${o.id}:${o.status}`).join("|")]);

  const pollOrders = async () => {
    const waiting = orders.filter((o) => o.status === "waiting");
    for (const o of waiting) {
      try {
        const r = await callOtpget<string>("sms", "getStatus", { id: o.id });
        const text = String(r.data || "");
        if (text.startsWith("STATUS_OK:")) {
          const code = text.slice("STATUS_OK:".length).trim();
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "received", code } : x));
        } else if (text === "STATUS_CANCEL") {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "cancelled" } : x));
        }
      } catch { /* ignore transient */ }
    }
  };

  const buy = async () => {
    if (!country || !service) return;
    setBuying(true);
    try {
      const r = await callOtpget<string>("sms", "getNumber", { service, country, type: 1 });
      const text = String(r.data || "");
      if (text.startsWith("ACCESS_NUMBER:")) {
        const [, id, phone] = text.split(":");
        const svcLabel = services[service]?.split(" - ")[0] || service;
        const cLabel = countries.find((c) => c.id === country)?.name || country;
        setOrders((prev) => [
          { id, phone, service: svcLabel, country: cLabel, createdAt: Date.now(), status: "waiting" },
          ...prev,
        ]);
        await refreshBalance();
        toast({ title: "Number purchased", description: `+${phone}` });
      } else {
        toast({ title: "Order failed", description: text || "Unknown error", variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Order failed", description: String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const setStatus = async (id: string, status: 3 | 6 | 8) => {
    try {
      const r = await callOtpget<string>("sms", "setStatus", { id, status });
      const text = String(r.data || "");
      if (text === "ACCESS_READY") {
        setOrders((prev) => prev.map((x) => x.id === id ? { ...x, status: "cancelled" } : x));
        toast({ title: "Cancelled & refunded" });
        await refreshBalance();
      } else if (text === "ACCESS_FINISH") {
        setOrders((prev) => prev.map((x) => x.id === id ? { ...x, status: "completed" } : x));
        toast({ title: "Order completed" });
      } else {
        toast({ title: text, variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Failed", description: String(e), variant: "destructive" });
    }
  };

  const filteredServices = useMemo(() => {
    const entries = Object.entries(services);
    const q = search.trim().toLowerCase();
    return (q ? entries.filter(([, v]) => v.toLowerCase().includes(q)) : entries).slice(0, 200);
  }, [services, search]);

  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied" });
  };

  return (
    <DashboardLayout title="OTP Numbers">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">
            Social Boost
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <KeyRound className="w-6 h-6 text-primary" /> One-time OTP Numbers
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Buy a disposable virtual number and receive an SMS verification code in seconds.
          </p>
        </div>

        <Card className="dash-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3 justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <Wallet className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Provider balance (PKR)</p>
                  <p className="font-heading font-bold text-lg text-foreground">
                    {balance === null ? <Skeleton className="h-5 w-20" /> : formatPkr(balance)}
                  </p>
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={refreshBalance} className="gap-1">
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </Button>
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-3">
                <Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" />
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-[1fr,1fr,auto]">
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Country</label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="w-full min-h-[44px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {countries.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Service</label>
                  <div className="grid gap-2">
                    <Input
                      placeholder="Search service (WhatsApp, Telegram, Google...)"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="text-sm min-h-[44px]"
                    />
                    <Select value={service} onValueChange={setService} disabled={loadingServices}>
                      <SelectTrigger className="w-full min-h-[44px] text-sm">
                        <SelectValue placeholder={loadingServices ? "Loading..." : "Choose service"} />
                      </SelectTrigger>
                      <SelectContent className="max-h-72">
                        {filteredServices.map(([id, label]) => (
                          <SelectItem key={id} value={id}>{label}</SelectItem>
                        ))}
                        {filteredServices.length === 0 && (
                          <div className="px-2 py-3 text-xs text-muted-foreground">No services match</div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-end">
                  <Button
                    className="w-full sm:w-auto min-h-[44px]"
                    onClick={buy}
                    disabled={!service || buying}
                  >
                    {buying ? "Buying..." : "Buy Number"}
                  </Button>
                </div>
              </div>
            )}

            {balance === 0 && (
              <div className="mt-4 text-[11px] rounded-lg border border-warning/30 bg-warning/10 text-warning-foreground px-3 py-2">
                Provider wallet is empty. Top up the OTPGet account to place OTP orders.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h3 className="text-sm font-heading font-semibold text-foreground">Active Orders</h3>
          {orders.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
              No orders yet. Buy a number to start receiving OTPs.
            </div>
          ) : (
            <div className="grid gap-2">
              {orders.map((o) => (
                <Card key={o.id} className="dash-card">
                  <CardContent className="p-3 flex flex-wrap items-center gap-3 justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-mono text-sm font-semibold text-foreground">+{o.phone}</p>
                        <Badge variant="outline" className="text-[10px]">{o.country}</Badge>
                        <Badge variant="outline" className="text-[10px]">{o.service}</Badge>
                      </div>
                      {o.code && (
                        <p className="text-xs mt-1 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-success" />
                          Code: <span className="font-mono font-bold text-primary">{o.code}</span>
                        </p>
                      )}
                      {o.status === "waiting" && (
                        <p className="text-[11px] text-muted-foreground mt-1">Waiting for SMS...</p>
                      )}
                      {o.status === "cancelled" && (
                        <p className="text-[11px] text-muted-foreground mt-1">Cancelled & refunded</p>
                      )}
                      {o.status === "completed" && (
                        <p className="text-[11px] text-muted-foreground mt-1">Completed</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => copy(o.phone)} className="gap-1">
                        <Copy className="w-3.5 h-3.5" /> Number
                      </Button>
                      {o.code && (
                        <Button size="sm" variant="outline" onClick={() => copy(o.code!)} className="gap-1">
                          <Copy className="w-3.5 h-3.5" /> Code
                        </Button>
                      )}
                      {o.status === "waiting" && (
                        <Button size="sm" variant="outline" onClick={() => setStatus(o.id, 8)} className="gap-1">
                          <X className="w-3.5 h-3.5" /> Cancel
                        </Button>
                      )}
                      {o.status === "received" && (
                        <Button size="sm" onClick={() => setStatus(o.id, 6)} className="gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Complete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <p className="text-[10px] text-muted-foreground">
            Cancellations are only allowed 2 minutes after purchase if no SMS was received.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
