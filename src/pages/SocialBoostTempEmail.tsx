import { useCallback, useEffect, useRef, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Mail, RefreshCw, Wallet, Copy, X, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import { callOtpget, formatNgn, pkrToNgn, socialBoostPurchase } from "@/lib/otpget";
import { useWallet } from "@/contexts/WalletContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Domain { domain: string; price: number; count: number }
interface Service { service_code: string; service_name: string; price: number; count: number }

const POPULAR_SITES: { value: string; label: string }[] = [
  { value: "telegram.com", label: "Telegram" },
  { value: "whatsapp.com", label: "WhatsApp" },
  { value: "facebook.com", label: "Facebook" },
  { value: "instagram.com", label: "Instagram" },
  { value: "twitter.com", label: "X / Twitter" },
  { value: "tiktok.com", label: "TikTok" },
  { value: "google.com", label: "Google" },
  { value: "youtube.com", label: "YouTube" },
  { value: "discord.com", label: "Discord" },
  { value: "openai.com", label: "OpenAI / ChatGPT" },
  { value: "netflix.com", label: "Netflix" },
  { value: "spotify.com", label: "Spotify" },
  { value: "amazon.com", label: "Amazon" },
  { value: "microsoft.com", label: "Microsoft" },
  { value: "apple.com", label: "Apple" },
  { value: "linkedin.com", label: "LinkedIn" },
  { value: "reddit.com", label: "Reddit" },
  { value: "paypal.com", label: "PayPal" },
  { value: "binance.com", label: "Binance" },
  { value: "coinbase.com", label: "Coinbase" },
];
const CUSTOM = "__custom__";

interface EmailOrder {
  id: string;
  external_id: string;
  email: string;
  label: string;
  status: string;
  code?: string;
  createdAt: string;
}

export default function SocialBoostTempEmail() {
  const { balance: walletNgn, loading: walletLoading, refresh: refreshWallet } = useWallet();
  const { user } = useAuth();

  const [server, setServer] = useState<"1" | "2">("1");
  const [site, setSite] = useState<string>("telegram.com");
  const [siteChoice, setSiteChoice] = useState<string>("telegram.com");
  const [customSite, setCustomSite] = useState<string>("");
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domain, setDomain] = useState<string>("");
  const [services, setServices] = useState<Service[]>([]);
  const [serviceId, setServiceId] = useState<string>("");
  const [serverDomain, setServerDomain] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [orders, setOrders] = useState<EmailOrder[]>([]);
  const pollRef = useRef<number | null>(null);

  const loadCatalog = useCallback(async (srv: "1" | "2", targetSite: string) => {
    setLoading(true);
    try {
      if (srv === "1") {
        const r = await callOtpget<any>("email", "getEmailServices", { server: 1 });
        const list: Service[] = r.data?.services ?? [];
        setServices(list);
        setServerDomain(r.data?.domain ?? "");
        setServiceId(list[0]?.service_code ?? "");
      } else {
        const r = await callOtpget<any>("email", "getEmailServices", { server: 2, site: targetSite });
        const list: Domain[] = r.data?.domains ?? [];
        setDomains(list);
        setDomain(list[0]?.domain ?? "");
        if (!list.length) {
          toast({ title: "No inboxes available", description: `No domains offered for ${targetSite}.`, variant: "destructive" });
        }
      }
    } catch (e) {
      toast({ title: "Failed to load inboxes", description: String(e), variant: "destructive" });
    }
    setLoading(false);
  }, []);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await (supabase as any)
      .from("social_boost_orders")
      .select("id, external_id, identifier, label, status, metadata, created_at")
      .eq("user_id", user.id)
      .eq("kind", "email")
      .order("created_at", { ascending: false })
      .limit(25);
    setOrders(
      (data || []).map((o: any) => ({
        id: o.id,
        external_id: o.external_id,
        email: o.identifier,
        label: o.label,
        status: o.status,
        code: o.metadata?.code || undefined,
        createdAt: o.created_at,
      })),
    );
  }, [user]);

  useEffect(() => { loadCatalog(server, site); /* eslint-disable-next-line */ }, [server]);
  useEffect(() => { loadOrders(); }, [loadOrders]);

  const applySiteChoice = async (v: string) => {
    setSiteChoice(v);
    if (v === CUSTOM) return;
    setSite(v);
    await loadCatalog("2", v);
  };

  const applyCustomSite = async () => {
    const clean = customSite.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!clean) return;
    setSite(clean);
    await loadCatalog("2", clean);
  };

  // Server-side polling keeps order status and refunds authoritative.
  const pollOrders = useCallback(async () => {
    const waiting = orders.filter((o) => o.status === "waiting");
    for (const o of waiting) {
      try {
        const r = await socialBoostPurchase<any>("email.status", { order_id: o.id });
        if (r.status !== "waiting") {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: r.status, code: r.code || x.code } : x));
          if (r.refunded) await refreshWallet();
        }
      } catch { /* transient */ }
    }
  }, [orders, refreshWallet]);

  useEffect(() => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    if (orders.some((o) => o.status === "waiting")) pollRef.current = window.setInterval(pollOrders, 8000);
    return () => { if (pollRef.current) window.clearInterval(pollRef.current); };
  }, [orders, pollOrders]);

  const buy = async () => {
    setBuying(true);
    try {
      const clientToken = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const payload = server === "1"
        ? { server: "1", service_id: serviceId, domain: serverDomain, client_token: clientToken }
        : { server: "2", site, domain, client_token: clientToken };
      const resp = await socialBoostPurchase<any>("email.buy", payload);
      await loadOrders();
      await refreshWallet();
      toast({
        title: resp.duplicate ? "Existing email reused" : `Email activated (${formatNgn(resp.cost_ngn)})`,
        description: resp.email,
      });
    } catch (e: any) {
      toast({ title: "Order failed", description: e?.message || String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const cancel = async (orderId: string) => {
    try {
      const r = await socialBoostPurchase<any>("email.cancel", { order_id: orderId });
      await loadOrders();
      if (r.refunded) await refreshWallet();
      toast({ title: r.refunded ? "Cancelled & refunded" : "Cancelled" });
    } catch (e: any) {
      toast({ title: "Failed", description: e?.message || String(e), variant: "destructive" });
    }
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast({ title: "Copied" }); };

  const canBuy = server === "1" ? !!serviceId : !!domain;

  return (
    <DashboardLayout title="Temporary Email">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">Social Boost</span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <Mail className="w-6 h-6 text-primary" /> Temporary Email
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Get a disposable email address for one-time verifications. Paid from your ViralPeak Wallet.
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
                <Button size="sm" variant="outline" onClick={() => { refreshWallet(); loadOrders(); }} className="gap-1"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
              </div>
            </div>

            <div className="mb-3">
              <label className="text-[11px] text-muted-foreground mb-1 block">Server</label>
              <Select value={server} onValueChange={(v) => setServer(v as "1" | "2")}>
                <SelectTrigger className="min-h-[44px] text-sm sm:max-w-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Server 1 (recommended)</SelectItem>
                  <SelectItem value="2">Server 2</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            ) : server === "1" ? (
              <div className="grid gap-3 sm:grid-cols-[1fr,auto]">
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Service {serverDomain && `(${serverDomain} inbox)`}</label>
                  <Select value={serviceId} onValueChange={setServiceId}>
                    <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder="Choose service" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {services.map((s) => (
                        <SelectItem key={s.service_code} value={s.service_code}>
                          {s.service_name} — {formatNgn(pkrToNgn(s.price))} ({s.count.toLocaleString()} left)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button className="w-full sm:w-auto min-h-[44px]" onClick={buy} disabled={!canBuy || buying}>{buying ? "Creating..." : "Create Email"}</Button>
                </div>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-[1fr,1fr,auto]">
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Target site</label>
                  <Select value={siteChoice} onValueChange={applySiteChoice}>
                    <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder="Pick a site" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {POPULAR_SITES.map((s) => (<SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>))}
                      <SelectItem value={CUSTOM}>Other (enter site)</SelectItem>
                    </SelectContent>
                  </Select>
                  {siteChoice === CUSTOM && (
                    <div className="flex gap-2 mt-2">
                      <Input
                        value={customSite}
                        onChange={(e) => setCustomSite(e.target.value)}
                        placeholder="e.g. mysite.com (no https://)"
                        className="text-sm min-h-[44px]"
                      />
                      <Button variant="outline" size="sm" className="min-h-[44px]" onClick={applyCustomSite}>Load</Button>
                    </div>
                  )}
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Email domain</label>
                  <Select value={domain} onValueChange={setDomain}>
                    <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder="Choose" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {domains.map((d) => (
                        <SelectItem key={d.domain} value={d.domain}>
                          {d.domain} — {formatNgn(pkrToNgn(d.price))} ({d.count.toLocaleString()} left)
                        </SelectItem>
                      ))}
                      {domains.length === 0 && (<div className="px-2 py-3 text-xs text-muted-foreground">No domains for this site</div>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button className="w-full sm:w-auto min-h-[44px]" onClick={buy} disabled={!canBuy || buying}>{buying ? "Creating..." : "Create Email"}</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h3 className="text-sm font-heading font-semibold text-foreground">Your Emails</h3>
          {orders.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">No emails yet.</div>
          ) : (
            <div className="grid gap-2">
              {orders.map((o) => (
                <Card key={o.id} className="dash-card">
                  <CardContent className="p-3">
                    <div className="flex flex-wrap items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-mono text-sm font-semibold text-foreground break-all">{o.email}</p>
                          <Badge variant="outline" className="text-[10px]">{o.label}</Badge>
                        </div>
                        {o.code && (<p className="text-xs mt-1 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-success" />Code: <span className="font-mono font-bold text-primary">{o.code}</span></p>)}
                        {o.status === "waiting" && (<p className="text-[11px] text-muted-foreground mt-1">Waiting for message...</p>)}
                        {o.status === "cancelled" && (<p className="text-[11px] text-muted-foreground mt-1">Cancelled & refunded</p>)}
                        {o.status === "expired" && (<p className="text-[11px] text-muted-foreground mt-1">Expired & refunded</p>)}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => copy(o.email)} className="gap-1"><Copy className="w-3.5 h-3.5" /> Email</Button>
                        {o.code && (<Button size="sm" variant="outline" onClick={() => copy(o.code!)} className="gap-1"><Copy className="w-3.5 h-3.5" /> Code</Button>)}
                        {o.status === "waiting" && (<Button size="sm" variant="outline" onClick={() => cancel(o.id)} className="gap-1"><X className="w-3.5 h-3.5" /> Cancel</Button>)}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
