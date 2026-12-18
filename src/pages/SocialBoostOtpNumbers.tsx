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
import { Link } from "react-router-dom";
import { callOtpget, formatNgn, pkrToNgn, socialBoostPurchase } from "@/lib/otpget";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";

interface Country { id: string; name: string }
interface ActiveOrder {
  id: string;
  external_id: string;
  phone: string;
  service: string;
  country: string;
  createdAt: number;
  code?: string;
  recovered?: boolean;
  status: "expired" | "waiting" | "received" | "cancelled" | "completed";
}

export default function SocialBoostOtpNumbers() {
  const { balance: walletNgn, loading: walletLoading, refresh: refreshWallet } = useWallet();
  const [server, setServer] = useState<"1" | "2">("1");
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

  // Load countries for the selected OTPGet server (type 1 / type 2).
  useEffect(() => {
    (async () => {
      setLoading(true);
      setCountry("");
      setServices({});
      setService("");
      try {
        const r = await callOtpget<Record<string, Country[]>>("sms", "getCountries", { type: Number(server) });
        const list = (r.data?.[server] ?? []).slice().sort((a, b) => a.name.localeCompare(b.name));
        setCountries(list);
        if (list[0]) setCountry(list[0].id);
      } catch (e) {
        toast({ title: "Failed to load countries", description: String(e), variant: "destructive" });
      }
      setLoading(false);
    })();
  }, [server]);

  useEffect(() => {
    if (!country) return;
    (async () => {
      setLoadingServices(true);
      setService("");
      try {
        const r = await callOtpget<Record<string, string>>("sms", "getServices", { country, type: Number(server) });
        setServices(r.data && typeof r.data === "object" ? r.data : {});
      } catch (e) {
        toast({ title: "Failed to load services", description: String(e), variant: "destructive" });
      }
      setLoadingServices(false);
    })();
  }, [country, server]);

  // Restore live orders from the database so a refresh never loses a purchase.
  useEffect(() => {
    (async () => {
      const { data, error } = await (supabase as any)
        .from("social_boost_orders")
        .select("*")
        .eq("kind", "otp")
        .in("status", ["waiting", "received"])
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) {
        toast({ title: "Could not load OTP orders", description: "Check Wallet history before buying another number.", variant: "destructive" });
        return;
      }
      if (data) {
        setOrders(data.map((o: any) => ({
          id: o.id,
          external_id: o.external_id,
          phone: o.identifier?.split(":")[0],
          recovered: o.metadata?.recovered_from_receipt,
          service: o.metadata?.service_label || o.metadata?.service || "Service",
          country: o.metadata?.country_label || o.metadata?.country || "",
          createdAt: new Date(o.created_at).getTime(),
          code: o.metadata?.code,
          status: o.status,
        })));
      }
    })();
  }, []);

  // Status polling is server-side: the backend records the code and handles refunds.
  const pollOrders = async () => {
    const waiting = orders.filter((o) => o.status === "waiting");
    for (const o of waiting) {
      try {
        const r = await socialBoostPurchase<any>("otp.status", { order_id: o.id });
        if (r?.status === "received" && r.code) {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "received", code: r.code } : x));
        } else if (r?.status === "expired") {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "expired" } : x));
        } else if (r?.status === "cancelled") {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "cancelled" } : x));
          refreshWallet();
        }
      } catch { /* ignore */ }
    }
  };

  useEffect(() => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    if (orders.some((o) => o.status === "waiting")) {
      pollRef.current = window.setInterval(pollOrders, 8000);
    }
    return () => { if (pollRef.current) window.clearInterval(pollRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.map((o) => `${o.id}:${o.status}`).join("|")]);

  const buy = async () => {
    if (!country || !service || buying) return;
    setBuying(true);
    const clientToken = `${service}-${country}-${server}-${Date.now()}`;
    try {
      const resp = await socialBoostPurchase<any>("otp.buy", { country, service, type: server, client_token: clientToken });
      const svcLabel = services[service]?.split(" - ")[0] || service;
      const cLabel = countries.find((c) => c.id === country)?.name || country;
      setOrders((prev) => prev.some((p) => p.id === resp.order.id) ? prev : [
        { id: resp.order.id, external_id: resp.external_id, phone: resp.phone, service: svcLabel, country: cLabel, createdAt: Date.now(), status: "waiting" },
        ...prev,
      ]);
      await refreshWallet();
      toast({ title: `Number purchased (${formatNgn(resp.cost_ngn)})`, description: `+${resp.phone}` });
    } catch (e: any) {
      toast({ title: "Order failed", description: e?.message || String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const setStatus = async (id: string, status: 3 | 6 | 8) => {
    try {
      const resp = await socialBoostPurchase<any>("otp.setStatus", { order_id: id, status });
      if (resp?.refunded) {
        setOrders((prev) => prev.map((x) => x.id === id ? { ...x, status: "cancelled" } : x));
        toast({ title: "Cancelled & refunded" });
        await refreshWallet();
      } else {
        setOrders((prev) => prev.map((x) => x.id === id ? { ...x, status: "completed" } : x));
        toast({ title: "Order completed" });
      }
    } catch (e: any) {
      toast({ title: "Failed", description: e?.message || String(e), variant: "destructive" });
    }
  };

  const filteredServices = useMemo(() => {
    const entries = Object.entries(services).map(([id, label]) => {
      // Provider labels look like "aliexpress - 9 PKR" or "aliexpress - 9"
      const m = /^(.*?)\s*-\s*([0-9.]+)(?:\s*(?:PKR|Rs\.?))?\s*$/i.exec(label);
      if (m) return [id, `${m[1].trim()} - ${formatNgn(pkrToNgn(m[2]))}`] as [string, string];
      return [id, label] as [string, string];
    });
    const q = search.trim().toLowerCase();
    return (q ? entries.filter(([, v]) => v.toLowerCase().includes(q)) : entries).slice(0, 200);
  }, [services, search]);

  const copy = (text: string) => { navigator.clipboard.writeText(text); toast({ title: "Copied" }); };

  return (
    <DashboardLayout title="OTP Numbers">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">Social Boost</span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <KeyRound className="w-6 h-6 text-primary" /> One-time OTP Numbers
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Buy a disposable virtual number and receive an SMS verification code in seconds. Paid from your ViralPeak Wallet.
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
                  <p className="text-[11px] text-muted-foreground">Your Wallet Balance</p>
                  <p className="font-heading font-bold text-lg text-foreground">
                    {walletLoading ? <Skeleton className="h-5 w-20" /> : formatNgn(walletNgn)}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" asChild><Link to="/dashboard/wallet">Fund Wallet</Link></Button>
                <Button size="sm" variant="outline" onClick={refreshWallet} className="gap-1"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
              </div>
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-[auto,1fr,1fr,auto]">
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Server</label>
                  <Select value={server} onValueChange={(v) => setServer(v as "1" | "2")}>
                    <SelectTrigger className="w-full sm:w-[120px] min-h-[44px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Server 1</SelectItem>
                      <SelectItem value="2">Server 2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Country</label>
                  <Select value={country} onValueChange={setCountry}>
                    <SelectTrigger className="w-full min-h-[44px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {countries.map((c) => (<SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Service</label>
                  <div className="grid gap-2">
                    <Input placeholder="Search service..." value={search} onChange={(e) => setSearch(e.target.value)} className="text-sm min-h-[44px]" />
                    <Select value={service} onValueChange={setService} disabled={loadingServices}>
                      <SelectTrigger className="w-full min-h-[44px] text-sm"><SelectValue placeholder={loadingServices ? "Loading..." : "Choose service"} /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {filteredServices.map(([id, label]) => (<SelectItem key={id} value={id}>{label}</SelectItem>))}
                        {filteredServices.length === 0 && (<div className="px-2 py-3 text-xs text-muted-foreground">No services match</div>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex items-end">
                  <Button className="w-full sm:w-auto min-h-[44px]" onClick={buy} disabled={!service || buying}>
                    {buying ? "Buying..." : "Buy Number"}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h3 className="text-sm font-heading font-semibold text-foreground">Active Orders</h3>
          {orders.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">No orders yet. Buy a number to start receiving OTPs.</div>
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
                      {o.code && (<p className="text-xs mt-1 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-success" />Code: <span className="font-mono font-bold text-primary">{o.code}</span></p>)}
                      {o.status === "waiting" && (<p className="text-[11px] text-muted-foreground mt-1">Waiting for SMS...</p>)}
                      {o.status === "expired" && (<p className="text-xs mt-1">The provider no longer has this activation. Contact support with your receipt.</p>)}
                      {o.status === "cancelled" && (<p className="text-[11px] text-muted-foreground mt-1">Cancelled & refunded</p>)}
                      {o.status === "completed" && (<p className="text-[11px] text-muted-foreground mt-1">Completed</p>)}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => copy(o.phone)} className="gap-1"><Copy className="w-3.5 h-3.5" /> Number</Button>
                      {o.code && (<Button size="sm" variant="outline" onClick={() => copy(o.code!)} className="gap-1"><Copy className="w-3.5 h-3.5" /> Code</Button>)}
                      {o.status === "waiting" && !o.recovered && (<Button size="sm" variant="outline" onClick={() => setStatus(o.id, 8)} className="gap-1"><X className="w-3.5 h-3.5" /> Cancel</Button>)}
                      {o.status === "received" && (<Button size="sm" onClick={() => setStatus(o.id, 6)} className="gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Complete</Button>)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          <p className="text-[10px] text-muted-foreground">Cancellations are only allowed 2 minutes after purchase if no SMS was received.</p>
        </div>
      </div>
    </DashboardLayout>
  );
}
