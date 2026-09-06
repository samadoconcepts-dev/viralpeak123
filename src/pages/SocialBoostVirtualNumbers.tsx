import { useEffect, useMemo, useRef, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { Phone, RefreshCw, Wallet, Copy, MessageSquare, RotateCw } from "lucide-react";
import { Link } from "react-router-dom";
import { callOtpget, formatNgn, pkrToNgn, socialBoostPurchase } from "@/lib/otpget";
import { useWallet } from "@/contexts/WalletContext";

interface RentalCountry { id: string; provider: string; name: string; country_code: string }
interface Pricing { duration_hours: string; price: string; country_name?: string }
interface SmsMsg { from: string; text: string; code: string; timestamp: string }
// Our own record — rentals are read from our database, scoped to the signed-in user.
interface DbRental {
  id: string; external_id: string; identifier: string; label: string;
  status: string; cost_ngn: number; created_at: string; metadata: any;
}

const DURATION_LABEL: Record<string, string> = {
  "12": "12 hours", "24": "1 day", "168": "1 week", "720": "1 month", "4320": "6 months", "8640": "1 year",
};

const regionName = (code: string) => {
  try { return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) || code; }
  catch { return code; }
};

const newToken = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`);

export default function SocialBoostVirtualNumbers() {
  const { balance: walletNgn, loading: walletLoading, refresh: refreshWallet } = useWallet();

  // Browse
  const [countries, setCountries] = useState<RentalCountry[]>([]);
  const [provider, setProvider] = useState<"1" | "2">("2");
  const [countryCode, setCountryCode] = useState<string>("");
  const [countrySearch, setCountrySearch] = useState("");
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [duration, setDuration] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [buying, setBuying] = useState(false);

  // My numbers
  const [rentals, setRentals] = useState<DbRental[]>([]);
  const [rentalFilter, setRentalFilter] = useState<string>("all");
  const [messages, setMessages] = useState<Record<string, SmsMsg[]>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [renewFor, setRenewFor] = useState<string | null>(null);
  const [renewDuration, setRenewDuration] = useState<string>("");
  const [renewPricing, setRenewPricing] = useState<Pricing[]>([]);
  const [renewing, setRenewing] = useState(false);
  const pollRef = useRef<number | null>(null);
  const buyToken = useRef<string>(newToken());
  const renewToken = useRef<string>(newToken());

  const loadRentals = async () => {
    try {
      const r = await socialBoostPurchase<{ rentals?: DbRental[] }>("rental.list");
      setRentals(r.rentals ?? []);
    } catch (e: any) {
      toast({ title: "Couldn't refresh your numbers", description: e?.message || String(e), variant: "destructive" });
    }
  };

  useEffect(() => { (async () => { setLoading(true); await loadRentals(); setLoading(false); })(); }, []);

  const loadSms = async (orderId: string) => {
    try {
      const r = await socialBoostPurchase<{ messages?: SmsMsg[] }>("rental.sms", { order_id: orderId });
      setMessages((prev) => ({ ...prev, [orderId]: r.messages ?? [] }));
    } catch (e: any) {
      toast({ title: "Failed to fetch SMS", description: e?.message || String(e), variant: "destructive" });
    }
  };

  // Poll SMS for active numbers with an open messages panel
  useEffect(() => {
    if (pollRef.current) window.clearInterval(pollRef.current);
    const activeIds = rentals.filter((r) => r.status === "active" && expanded[r.id]).map((r) => r.id);
    if (activeIds.length === 0) return;
    pollRef.current = window.setInterval(() => { activeIds.forEach(loadSms); }, 10000);
    return () => { if (pollRef.current) window.clearInterval(pollRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rentals.map(r => `${r.id}:${r.status}:${expanded[r.id] ? 1 : 0}`).join("|")]);

  // Load countries when provider changes (catalog only — no account data)
  useEffect(() => {
    (async () => {
      setCountryCode(""); setPricing([]); setDuration("");
      try {
        const r = await callOtpget<{ countries?: RentalCountry[] }>("rental", "getRentalCountries", { provider });
        const list = r.data?.countries ?? [];
        setCountries(list);
        if (list[0]) setCountryCode(list[0].country_code);
      } catch (e: any) {
        toast({ title: "Failed to load countries", description: e?.message || String(e), variant: "destructive" });
      }
    })();
  }, [provider]);

  // Pricing on country change
  useEffect(() => {
    if (!countryCode) return;
    (async () => {
      setLoadingPricing(true); setDuration("");
      try {
        const r = await callOtpget<{ pricing?: Pricing[] }>("rental", "getRentalPricing", { country_code: countryCode, provider });
        setPricing(r.data?.pricing ?? []);
      } catch (e: any) {
        toast({ title: "Failed to load pricing", description: e?.message || String(e), variant: "destructive" });
      }
      setLoadingPricing(false);
    })();
  }, [countryCode, provider]);

  const buy = async () => {
    if (!countryCode || !duration || buying) return;
    setBuying(true);
    try {
      const resp = await socialBoostPurchase<any>("rental.rent", {
        country_code: countryCode, provider, duration_hours: duration, client_token: buyToken.current,
      });
      toast({
        title: resp.duplicate ? "Already purchased" : `Virtual number purchased (${formatNgn(resp.cost_ngn)})`,
        description: resp.provider_data?.phone ? `+${resp.provider_data.phone}` : resp.order?.identifier ? `+${resp.order.identifier}` : "Success",
      });
      buyToken.current = newToken();
      await Promise.all([refreshWallet(), loadRentals()]);
    } catch (e: any) {
      toast({ title: "Purchase failed", description: e?.message || String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const toggleExpand = (r: DbRental) => {
    const next = !expanded[r.id];
    setExpanded((p) => ({ ...p, [r.id]: next }));
    if (next && !messages[r.id]) loadSms(r.id);
  };

  const openRenew = async (r: DbRental) => {
    setRenewFor(r.id); setRenewDuration(""); setRenewPricing([]);
    try {
      const pr = await callOtpget<{ pricing?: Pricing[] }>("rental", "getRentalPricing", {
        country_code: String(r.metadata?.country_code || ""), provider: String(r.metadata?.provider || "2"),
      });
      setRenewPricing(pr.data?.pricing ?? []);
    } catch (e: any) {
      toast({ title: "Couldn't load renewal pricing", description: e?.message || String(e), variant: "destructive" });
    }
  };

  const doRenew = async () => {
    if (!renewFor || !renewDuration || renewing) return;
    setRenewing(true);
    try {
      // Our own record id — the backend resolves and updates that exact order.
      const resp = await socialBoostPurchase<any>("rental.renew", {
        order_id: renewFor, duration_hours: renewDuration, client_token: renewToken.current,
      });
      toast({ title: resp.duplicate ? "Already renewed" : `Renewed (${formatNgn(resp.cost_ngn)})` });
      renewToken.current = newToken();
      setRenewFor(null); setRenewDuration(""); setRenewPricing([]);
      await Promise.all([refreshWallet(), loadRentals()]);
    } catch (e: any) {
      toast({ title: "Renewal failed", description: e?.message || String(e), variant: "destructive" });
    }
    setRenewing(false);
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast({ title: "Copied" }); };

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return q ? countries.filter((c) => c.name.toLowerCase().includes(q) || c.country_code.toLowerCase().includes(q)) : countries;
  }, [countries, countrySearch]);

  const durationsAvailable = pricing.map((p) => ({
    value: p.duration_hours,
    label: `${DURATION_LABEL[p.duration_hours] ?? p.duration_hours + "h"} • ${formatNgn(pkrToNgn(p.price))}`,
  }));

  const countryOf = (r: DbRental) => String(r.metadata?.country_code || "").toUpperCase();

  const filteredRentals = useMemo(() => {
    if (rentalFilter === "all") return rentals;
    return rentals.filter((r) => countryOf(r) === rentalFilter.toUpperCase());
  }, [rentals, rentalFilter]);

  const rentalCountryOptions = useMemo(
    () => Array.from(new Set(rentals.map(countryOf).filter(Boolean))),
    [rentals],
  );

  return (
    <DashboardLayout title="Virtual Numbers">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">Social Boost</span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <Phone className="w-6 h-6 text-primary" /> Virtual Numbers
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Rent a virtual phone number to receive SMS on any service. Paid from your ViralPeak Wallet.
          </p>
        </div>

        {/* Wallet + purchase form */}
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
              <div className="grid gap-3 sm:grid-cols-4"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            ) : (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-[1fr,2fr,1fr,auto]">
                  <div>
                    <label className="text-[11px] text-muted-foreground mb-1 block">Server</label>
                    <Select value={provider} onValueChange={(v) => setProvider(v as "1" | "2")}>
                      <SelectTrigger className="min-h-[44px] text-sm"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="1">Server 1</SelectItem><SelectItem value="2">Server 2</SelectItem></SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground mb-1 block">Country</label>
                    <div className="grid gap-2">
                      <Input placeholder="Search countries..." value={countrySearch} onChange={(e) => setCountrySearch(e.target.value)} className="text-sm min-h-[44px]" />
                      <Select value={countryCode} onValueChange={setCountryCode}>
                        <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder="Choose country" /></SelectTrigger>
                        <SelectContent className="max-h-72">
                          {filteredCountries.map((c) => (
                            <SelectItem key={`${c.provider}-${c.country_code}`} value={c.country_code}>
                              {c.name} ({regionName(c.country_code)})
                            </SelectItem>
                          ))}
                          {filteredCountries.length === 0 && (<div className="px-2 py-3 text-xs text-muted-foreground">No countries match</div>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-muted-foreground mb-1 block">Duration</label>
                    <Select value={duration} onValueChange={setDuration} disabled={loadingPricing}>
                      <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder={loadingPricing ? "Loading..." : "Choose"} /></SelectTrigger>
                      <SelectContent>
                        {durationsAvailable.map((d) => (<SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>))}
                        {durationsAvailable.length === 0 && (<div className="px-2 py-3 text-xs text-muted-foreground">No pricing available</div>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button className="w-full sm:w-auto min-h-[44px]" onClick={buy} disabled={!duration || buying}>{buying ? "Purchasing..." : "Buy Number"}</Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* My Virtual Numbers */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-heading font-semibold text-foreground">My Virtual Numbers</h3>
            <div className="flex items-center gap-2">
              {rentalCountryOptions.length > 0 && (
                <Select value={rentalFilter} onValueChange={setRentalFilter}>
                  <SelectTrigger className="h-8 text-xs w-[150px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All countries</SelectItem>
                    {rentalCountryOptions.map((cc) => (<SelectItem key={cc} value={cc}>{regionName(cc)}</SelectItem>))}
                  </SelectContent>
                </Select>
              )}
              <Button size="sm" variant="ghost" onClick={loadRentals} className="gap-1 h-8"><RefreshCw className="w-3.5 h-3.5" /> Refresh</Button>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-2"><Skeleton className="h-20" /><Skeleton className="h-20" /></div>
          ) : filteredRentals.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
              No virtual numbers yet. Purchase one above to start receiving SMS.
            </div>
          ) : (
            <div className="grid gap-2">
              {filteredRentals.map((r) => (
                <Card key={r.id} className="dash-card">
                  <CardContent className="p-3">
                    <div className="flex flex-wrap items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-mono text-sm font-semibold text-foreground">+{r.identifier}</p>
                          <Badge variant="outline" className="text-[10px]">{regionName(countryOf(r))}</Badge>
                          <Badge variant="outline" className="text-[10px]">Server {r.metadata?.provider ?? "?"}</Badge>
                          <Badge variant="outline" className={`text-[10px] ${r.status === "active" ? "text-success border-success/25" : ""}`}>{r.status}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          {r.metadata?.expires ? `Expires: ${r.metadata.expires}` : `Purchased: ${new Date(r.created_at).toLocaleString()}`} • {formatNgn(Number(r.cost_ngn))}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => copy(r.identifier)} className="gap-1"><Copy className="w-3.5 h-3.5" /> Copy</Button>
                        <Button size="sm" variant="outline" onClick={() => toggleExpand(r)} className="gap-1"><MessageSquare className="w-3.5 h-3.5" /> {expanded[r.id] ? "Hide SMS" : "View SMS"}</Button>
                        <Button size="sm" variant="outline" onClick={() => openRenew(r)} className="gap-1"><RotateCw className="w-3.5 h-3.5" /> Renew</Button>
                      </div>
                    </div>

                    {expanded[r.id] && (
                      <div className="mt-3 border-t border-border pt-2 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="text-[11px] font-semibold text-foreground">SMS History</p>
                          <Button size="sm" variant="ghost" onClick={() => loadSms(r.id)} className="h-7 gap-1 text-[11px]"><RefreshCw className="w-3 h-3" /> Refresh</Button>
                        </div>
                        {!messages[r.id] ? (
                          <Skeleton className="h-12" />
                        ) : messages[r.id].length === 0 ? (
                          <p className="text-[11px] text-muted-foreground">No messages received yet. Auto-refreshing every 10s.</p>
                        ) : (
                          messages[r.id].map((m, i) => (
                            <div key={i} className="text-[11px] rounded-md bg-muted/40 border border-border px-2 py-1.5">
                              <p className="text-foreground/90 break-words">{m.text}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">{m.from} • {m.timestamp}{m.code ? ` • Code: ${m.code}` : ""}</p>
                            </div>
                          ))
                        )}
                      </div>
                    )}

                    {renewFor === r.id && (
                      <div className="mt-3 border-t border-border pt-3 space-y-2">
                        <p className="text-[11px] font-semibold text-foreground">Renew this number</p>
                        <div className="grid gap-2 sm:grid-cols-[1fr,auto,auto]">
                          <Select value={renewDuration} onValueChange={setRenewDuration}>
                            <SelectTrigger className="min-h-[40px] text-sm"><SelectValue placeholder="Choose duration" /></SelectTrigger>
                            <SelectContent>
                              {renewPricing.map((p) => (
                                <SelectItem key={p.duration_hours} value={p.duration_hours}>
                                  {DURATION_LABEL[p.duration_hours] ?? p.duration_hours + "h"} • {formatNgn(pkrToNgn(p.price))}
                                </SelectItem>
                              ))}
                              {renewPricing.length === 0 && (<div className="px-2 py-3 text-xs text-muted-foreground">No pricing</div>)}
                            </SelectContent>
                          </Select>
                          <Button size="sm" onClick={doRenew} disabled={!renewDuration || renewing}>{renewing ? "Renewing..." : "Confirm"}</Button>
                          <Button size="sm" variant="ghost" onClick={() => { setRenewFor(null); setRenewDuration(""); setRenewPricing([]); }}>Cancel</Button>
                        </div>
                      </div>
                    )}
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
