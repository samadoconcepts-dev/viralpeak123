import { useEffect, useMemo, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Globe, Wallet, RefreshCw, Search, QrCode, Copy, Download, Loader2 } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { formatNgn, socialBoostPurchase } from "@/lib/otpget";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface EsimPackage {
  packageCode: string;
  slug?: string;
  name: string;
  price: number; // in 1/10000 USD
  volume: number; // bytes
  duration: number; // days
  location?: string;
  locationLogo?: string;
  operatorList?: any[];
  currencyCode?: string;
  favorite?: boolean;
  smsStatus?: number;
  dataType?: number;
}

interface SbOrder {
  id: string;
  kind: string;
  label: string | null;
  identifier: string | null;
  qr_code: string | null;
  activation_data: any;
  status: string;
  cost_ngn: number;
  external_id: string | null;
  created_at: string;
  metadata: any;
}

const PAGE_SIZE = 12;
const USD_TO_NGN_APPROX = 1600 * 1.30; // for display estimate; server is authoritative

const regionDisplay = (() => {
  try { return new Intl.DisplayNames(["en"], { type: "region" }); } catch { return null; }
})();

function fullRegionName(code: string): string {
  const c = code.trim().toUpperCase();
  if (!c) return code;
  if (c.length !== 2) return c; // already a word like "Europe"
  try { return regionDisplay?.of(c) || c; } catch { return c; }
}

function prettyLocation(loc?: string | null): string {
  if (!loc) return "Global";
  const parts = loc.split(",").map((s) => s.trim()).filter(Boolean).map(fullRegionName);
  return parts.join(", ");
}

function humanBytes(b: number): string {
  if (!b) return "—";
  const gb = b / 1024 / 1024 / 1024;
  if (gb >= 1) return `${gb.toFixed(gb >= 10 ? 0 : 1)} GB`;
  const mb = b / 1024 / 1024;
  return `${Math.round(mb)} MB`;
}

function estimateNgn(price: number): number {
  const usd = price / 10000;
  return Math.ceil(usd * USD_TO_NGN_APPROX);
}

export default function SocialBoostEsim() {
  const { user } = useAuth();
  const { balance: walletNgn, loading: walletLoading, refresh: refreshWallet } = useWallet();

  const [packages, setPackages] = useState<EsimPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [region, setRegion] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [buyingCode, setBuyingCode] = useState<string | null>(null);
  const [orders, setOrders] = useState<SbOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [qrDialog, setQrDialog] = useState<SbOrder | null>(null);
  const [supplierDown, setSupplierDown] = useState(false);

  const loadPackages = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("esim-access-proxy", {
        body: { path: "package/list", payload: { locationCode: "", type: "" } },
      });
      if (error) throw new Error(error.message);
      const list = data?.data?.obj?.packageList ?? [];
      setPackages(list);
    } catch (e: any) {
      toast({ title: "Failed to load eSIM plans", description: e?.message || String(e), variant: "destructive" });
    }
    setLoading(false);
  };

  const loadOrders = async () => {
    if (!user) return;
    setOrdersLoading(true);
    const { data } = await (supabase as any)
      .from("social_boost_orders")
      .select("*")
      .eq("user_id", user.id)
      .eq("kind", "esim")
      .order("created_at", { ascending: false });
    setOrders(data ?? []);
    setOrdersLoading(false);
  };

  useEffect(() => { loadPackages(); }, []);
  useEffect(() => { loadOrders(); }, [user]);
  useEffect(() => {
    if (!user) return;
    socialBoostPurchase<any>("esim.availability")
      .then((r) => setSupplierDown(r?.available === false))
      .catch(() => setSupplierDown(false));
  }, [user]);

  const regions = useMemo(() => {
    const s = new Set<string>();
    packages.forEach((p) => {
      const first = p.location?.split(",")[0]?.trim();
      if (first) s.add(first);
    });
    return Array.from(s)
      .map((code) => ({ code, name: fullRegionName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [packages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return packages.filter((p) => {
      if (region !== "all" && !p.location?.toLowerCase().includes(region.toLowerCase())) return false;
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.location?.toLowerCase().includes(q) ||
        p.packageCode?.toLowerCase().includes(q)
      );
    });
  }, [packages, search, region]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => { setPage(1); }, [search, region]);

  const buy = async (pkg: EsimPackage) => {
    setBuyingCode(pkg.packageCode);
    try {
      const resp = await socialBoostPurchase<any>("esim.buy", { package_code: pkg.packageCode, count: 1 });
      toast({ title: `eSIM purchased (${formatNgn(resp.cost_ngn)})`, description: pkg.name });
      await Promise.all([refreshWallet(), loadOrders()]);
      // Auto-open QR if we got one
      const fresh = await (supabase as any).from("social_boost_orders").select("*").eq("id", resp.order.id).single();
      if (fresh.data?.qr_code) setQrDialog(fresh.data);
    } catch (e: any) {
      toast({ title: "Purchase failed", description: e?.message || String(e), variant: "destructive" });
    }
    setBuyingCode(null);
  };

  const refreshOrder = async (orderId: string) => {
    try {
      await socialBoostPurchase("esim.refresh", { order_id: orderId });
      await loadOrders();
      toast({ title: "Refreshed" });
    } catch (e: any) {
      toast({ title: "Refresh failed", description: e?.message || String(e), variant: "destructive" });
    }
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast({ title: "Copied" }); };

  return (
    <DashboardLayout title="eSIM Marketplace">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">Social Boost</span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <Globe className="w-6 h-6 text-primary" /> eSIM Marketplace
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Prepaid travel eSIMs for 200+ countries. Instant QR delivery. Paid from your ViralPeak Wallet.
          </p>
        </div>

        {/* Wallet */}
        {supplierDown && (
          <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-foreground">
            eSIM plans are temporarily unavailable while we top up our supplier account. Nothing will be charged to your wallet in the meantime.
          </div>
        )}

        <Card className="dash-card">
          <CardContent className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-3 justify-between">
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
          </CardContent>
        </Card>

        {/* Filters */}
        <Card className="dash-card">
          <CardContent className="p-4 sm:p-5 grid gap-3 sm:grid-cols-[1fr,auto,auto]">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search country, region, or plan..." className="pl-9 min-h-[44px]" />
            </div>
            <Select value={region} onValueChange={setRegion}>
              <SelectTrigger className="min-h-[44px] min-w-[180px] text-sm"><SelectValue placeholder="Region" /></SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="all">All regions</SelectItem>
                {regions.map((r) => (<SelectItem key={r.code} value={r.code}>{r.name}</SelectItem>))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={loadPackages} className="gap-1 min-h-[44px]"><RefreshCw className="w-3.5 h-3.5" /> Reload</Button>
          </CardContent>
        </Card>

        {/* Plans grid */}
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
            No plans match your filters.
          </div>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {paged.map((p) => {
                const priceNgn = estimateNgn(p.price);
                const canAfford = walletNgn >= priceNgn;
                return (
                  <Card key={p.packageCode} className="dash-card flex flex-col overflow-hidden">
                    <CardContent className="p-4 flex flex-col flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-heading font-semibold text-sm text-foreground line-clamp-2 break-words">{p.name}</p>
                          <p
                            className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 break-words"
                            title={prettyLocation(p.location)}
                          >
                            {prettyLocation(p.location)}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-[10px] shrink-0">{humanBytes(p.volume)}</Badge>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-muted-foreground mt-1">
                        <span>{p.duration} days</span>
                        {p.smsStatus === 1 && <span>• SMS</span>}
                      </div>
                      <div className="mt-auto pt-3 flex items-end justify-between">
                        <div>
                          <p className="text-[10px] text-muted-foreground">Price</p>
                          <p className="font-heading font-bold text-primary text-base">{formatNgn(priceNgn)}</p>
                        </div>
                        <Button size="sm" onClick={() => buy(p)} disabled={buyingCode === p.packageCode || !canAfford || supplierDown} className="min-h-[36px]">
                          {buyingCode === p.packageCode ? (<><Loader2 className="w-3.5 h-3.5 animate-spin" /></>) : supplierDown ? "Unavailable" : canAfford ? "Buy eSIM" : "Fund wallet"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>Previous</Button>
                <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>Next</Button>
              </div>
            )}
          </>
        )}

        {/* Orders */}
        <div className="space-y-2 pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-heading font-semibold text-foreground">Your eSIMs</h3>
            <Button size="sm" variant="ghost" onClick={loadOrders} className="gap-1 h-8"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
          </div>
          {ordersLoading ? (
            <Skeleton className="h-20" />
          ) : orders.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
              No eSIMs yet. Buy a plan above to get started.
            </div>
          ) : (
            <div className="grid gap-2">
              {orders.map((o) => (
                <Card key={o.id} className="dash-card">
                  <CardContent className="p-3 flex flex-wrap items-center gap-3 justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-foreground truncate">{o.label}</p>
                        <Badge variant="outline" className={`text-[10px] ${o.status === "active" ? "text-success border-success/25" : ""}`}>{o.status}</Badge>
                        <Badge variant="outline" className="text-[10px]">{formatNgn(o.cost_ngn)}</Badge>
                      </div>
                      {o.identifier && <p className="font-mono text-[11px] text-muted-foreground mt-1 truncate">ICCID: {o.identifier}</p>}
                      <p className="text-[10px] text-muted-foreground mt-0.5">{new Date(o.created_at).toLocaleString()}</p>
                    </div>
                    <div className="flex gap-2">
                      {o.qr_code ? (
                        <Button size="sm" onClick={() => setQrDialog(o)} className="gap-1"><QrCode className="w-3.5 h-3.5" /> View QR</Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => refreshOrder(o.id)} className="gap-1"><RefreshCw className="w-3.5 h-3.5" /> Check</Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        <Dialog open={!!qrDialog} onOpenChange={(v) => !v && setQrDialog(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>{qrDialog?.label}</DialogTitle></DialogHeader>
            {qrDialog?.qr_code && (
              <div className="space-y-3">
                {qrDialog.qr_code.startsWith("http") ? (
                  <img src={qrDialog.qr_code} alt="eSIM QR" className="w-full rounded-lg border border-border bg-white p-4" />
                ) : (
                  <div className="rounded-lg border border-border p-4 font-mono text-xs break-all bg-muted/30">{qrDialog.qr_code}</div>
                )}
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => copy(qrDialog.qr_code!)} className="flex-1 gap-1"><Copy className="w-3.5 h-3.5" /> Copy activation</Button>
                  {qrDialog.qr_code.startsWith("http") && (
                    <Button size="sm" variant="outline" asChild className="flex-1 gap-1">
                      <a href={qrDialog.qr_code} download target="_blank" rel="noreferrer"><Download className="w-3.5 h-3.5" /> Download</a>
                    </Button>
                  )}
                </div>
                <div className="rounded-lg border border-border p-3 text-[11px] text-muted-foreground space-y-1.5">
                  <p className="font-semibold text-foreground text-xs">Installation</p>
                  <p>iPhone: Settings → Cellular → Add eSIM → Use QR Code</p>
                  <p>Android: Settings → Network → SIM manager → Add eSIM</p>
                  <p>Or paste the activation code manually if scanning fails.</p>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}