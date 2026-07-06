import { useEffect, useRef, useState } from "react";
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

interface Domain { domain: string; price: number; count: number }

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
  id: string; external_id: string; email: string; domain: string; site: string;
  createdAt: number; status: "waiting" | "received" | "cancelled"; code?: string; raw?: string;
}

export default function SocialBoostTempEmail() {
  const { balance: walletNgn, loading: walletLoading, refresh: refreshWallet } = useWallet();
  const [site, setSite] = useState<string>("telegram.com");
  const [siteChoice, setSiteChoice] = useState<string>("telegram.com");
  const [customSite, setCustomSite] = useState<string>("");
  const [domains, setDomains] = useState<Domain[]>([]);
  const [domain, setDomain] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(false);
  const [orders, setOrders] = useState<EmailOrder[]>([]);
  const pollRef = useRef<number | null>(null);

  const loadDomains = async (targetSite: string) => {
    if (!targetSite) return;
    try {
      const r = await callOtpget<{ domains?: Domain[] }>("email", "getEmailServices", { server: 2, site: targetSite });
      const list = (r.data as any)?.domains ?? [];
      setDomains(list);
      setDomain(list[0]?.domain ?? "");
      if (!list.length) {
        toast({ title: "No inboxes available", description: `No domains offered for ${targetSite}. Try another site.`, variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Failed to load domains", description: String(e), variant: "destructive" });
    }
  };

  useEffect(() => { (async () => { setLoading(true); await loadDomains(site); setLoading(false); })(); /* eslint-disable-next-line */ }, []);

  const applySiteChoice = async (v: string) => {
    setSiteChoice(v);
    if (v === CUSTOM) return;
    setSite(v);
    await loadDomains(v);
  };

  const applyCustomSite = async () => {
    const clean = customSite.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!clean) return;
    setSite(clean);
    await loadDomains(clean);
  };

  const pollOrders = async () => {
    const waiting = orders.filter((o) => o.status === "waiting");
    for (const o of waiting) {
      try {
        const r = await callOtpget<any>("email", "getEmailCode", { email_id: o.external_id, server: 2 });
        const d = r.data;
        if (d?.status === "200" && d?.messages?.length) {
          const first = d.messages[0];
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "received", code: first.code || "", raw: first.text || first.subject } : x));
        } else if (d?.status === "300") {
          setOrders((prev) => prev.map((x) => x.id === o.id ? { ...x, status: "cancelled" } : x));
        }
      } catch { /* ignore */ }
    }
  };

  useEffect(() => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    if (orders.some((o) => o.status === "waiting")) pollRef.current = window.setInterval(pollOrders, 8000);
    return () => { if (pollRef.current) window.clearInterval(pollRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders.map((o) => `${o.id}:${o.status}`).join("|")]);

  const buy = async () => {
    if (!domain || !site) return;
    setBuying(true);
    try {
      const resp = await socialBoostPurchase<any>("email.buy", { site, domain, server: 2 });
      setOrders((prev) => [
        { id: resp.order.id, external_id: String(resp.order.external_id), email: resp.email, domain, site, createdAt: Date.now(), status: "waiting" },
        ...prev,
      ]);
      await refreshWallet();
      toast({ title: `Email activated (${formatNgn(resp.cost_ngn)})`, description: resp.email });
    } catch (e: any) {
      toast({ title: "Order failed", description: e?.message || String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const cancel = async (orderId: string) => {
    try {
      await socialBoostPurchase("email.cancel", { order_id: orderId });
      setOrders((prev) => prev.map((x) => x.id === orderId ? { ...x, status: "cancelled" } : x));
      toast({ title: "Cancelled & refunded" });
      await refreshWallet();
    } catch (e: any) {
      toast({ title: "Failed", description: e?.message || String(e), variant: "destructive" });
    }
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast({ title: "Copied" }); };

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
                <Button size="sm" variant="outline" onClick={refreshWallet} className="gap-1"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
              </div>
            </div>

            {loading ? (
              <div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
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
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Tip: enter the exact domain the verification email will come from.
                  </p>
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
                  <Button className="w-full sm:w-auto min-h-[44px]" onClick={buy} disabled={!domain || buying}>{buying ? "Creating..." : "Create Email"}</Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <h3 className="text-sm font-heading font-semibold text-foreground">Active Emails</h3>
          {orders.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">No active emails yet.</div>
          ) : (
            <div className="grid gap-2">
              {orders.map((o) => (
                <Card key={o.id} className="dash-card">
                  <CardContent className="p-3">
                    <div className="flex flex-wrap items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-mono text-sm font-semibold text-foreground break-all">{o.email}</p>
                          <Badge variant="outline" className="text-[10px]">{o.site}</Badge>
                        </div>
                        {o.code && (<p className="text-xs mt-1 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-success" />Code: <span className="font-mono font-bold text-primary">{o.code}</span></p>)}
                        {o.raw && !o.code && (<p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{o.raw}</p>)}
                        {o.status === "waiting" && (<p className="text-[11px] text-muted-foreground mt-1">Waiting for message...</p>)}
                        {o.status === "cancelled" && (<p className="text-[11px] text-muted-foreground mt-1">Cancelled & refunded</p>)}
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