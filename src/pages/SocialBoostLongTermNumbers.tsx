import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { CalendarClock, RefreshCw, Wallet, Copy, MessageSquare } from "lucide-react";
import { callOtpget, formatPkr, parseBalance } from "@/lib/otpget";

interface RentalCountry { id: string; provider: string; name: string; country_code: string }
interface Pricing { id: string; duration_hours: string; price: string; country_name: string }
interface Rental {
  id: string; server: string; phone_number: string; order_id: string;
  status: string; country_code: string; expiry_time: string;
}
interface SmsMsg { from: string; text: string; code: string; timestamp: string }

const DURATION_LABEL: Record<string, string> = {
  "12": "12 hours", "24": "1 day", "168": "1 week",
  "720": "1 month", "4320": "6 months", "8640": "1 year",
};

export default function SocialBoostLongTermNumbers() {
  const [balance, setBalance] = useState<number | null>(null);
  const [countries, setCountries] = useState<RentalCountry[]>([]);
  const [provider, setProvider] = useState<"1" | "2">("2");
  const [countryCode, setCountryCode] = useState<string>("");
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [duration, setDuration] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadingPricing, setLoadingPricing] = useState(false);
  const [buying, setBuying] = useState(false);
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [messages, setMessages] = useState<Record<string, SmsMsg[]>>({});

  const refreshBalance = async () => {
    try {
      const r = await callOtpget<string>("sms", "getBalance");
      setBalance(parseBalance(String(r.data)));
    } catch { setBalance(0); }
  };

  const loadRentals = async () => {
    try {
      const r = await callOtpget<{ rentals?: Rental[] }>("rental", "getMyRentals");
      setRentals(r.data?.rentals ?? []);
    } catch { /* ignore */ }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([refreshBalance(), loadRentals()]);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      setCountryCode("");
      setPricing([]);
      setDuration("");
      try {
        const r = await callOtpget<{ countries?: RentalCountry[] }>("rental", "getRentalCountries", { provider });
        const list = r.data?.countries ?? [];
        setCountries(list);
        if (list[0]) setCountryCode(list[0].country_code);
      } catch (e) {
        toast({ title: "Failed to load countries", description: String(e), variant: "destructive" });
      }
    })();
  }, [provider]);

  useEffect(() => {
    if (!countryCode) return;
    (async () => {
      setLoadingPricing(true);
      setDuration("");
      try {
        const r = await callOtpget<{ pricing?: Pricing[] }>("rental", "getRentalPricing", { country_code: countryCode, provider });
        setPricing(r.data?.pricing ?? []);
      } catch (e) {
        toast({ title: "Failed to load pricing", description: String(e), variant: "destructive" });
      }
      setLoadingPricing(false);
    })();
  }, [countryCode, provider]);

  const rent = async () => {
    if (!countryCode || !duration) return;
    setBuying(true);
    try {
      const r = await callOtpget<any>("rental", "rentNumber", {
        country_code: countryCode, provider, duration_hours: duration,
      });
      const d = r.data;
      if (d?.status === "200") {
        toast({ title: "Number rented", description: `+${d.phone} • expires ${d.expires}` });
        await Promise.all([refreshBalance(), loadRentals()]);
      } else {
        toast({ title: "Rental failed", description: d?.message || "Unknown error", variant: "destructive" });
      }
    } catch (e) {
      toast({ title: "Rental failed", description: String(e), variant: "destructive" });
    }
    setBuying(false);
  };

  const loadSms = async (orderId: string) => {
    try {
      const r = await callOtpget<{ messages?: SmsMsg[] }>("rental", "getRentalSMS", { order_id: orderId });
      setMessages((prev) => ({ ...prev, [orderId]: r.data?.messages ?? [] }));
    } catch (e) {
      toast({ title: "Failed to fetch SMS", description: String(e), variant: "destructive" });
    }
  };

  const copy = (t: string) => { navigator.clipboard.writeText(t); toast({ title: "Copied" }); };

  const durationsAvailable = pricing.map((p) => ({
    value: p.duration_hours,
    label: `${DURATION_LABEL[p.duration_hours] ?? p.duration_hours + "h"} — ${formatPkr(p.price)}`,
  }));

  return (
    <DashboardLayout title="Long-Term Numbers">
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="text-center mb-2">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">
            Social Boost
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight flex items-center justify-center gap-2">
            <CalendarClock className="w-6 h-6 text-primary" /> Long-term Rental Numbers
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Rent a dedicated phone number for hours, days, or months. Receive unlimited SMS while active.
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
              <div className="grid gap-3 sm:grid-cols-4"><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /><Skeleton className="h-10" /></div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-[1fr,1fr,1fr,auto]">
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Server</label>
                  <Select value={provider} onValueChange={(v) => setProvider(v as "1" | "2")}>
                    <SelectTrigger className="min-h-[44px] text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">Server 1</SelectItem>
                      <SelectItem value="2">Server 2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Country</label>
                  <Select value={countryCode} onValueChange={setCountryCode}>
                    <SelectTrigger className="min-h-[44px] text-sm"><SelectValue placeholder="Choose" /></SelectTrigger>
                    <SelectContent className="max-h-72">
                      {countries.map((c) => (
                        <SelectItem key={`${c.provider}-${c.country_code}`} value={c.country_code}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-[11px] text-muted-foreground mb-1 block">Duration</label>
                  <Select value={duration} onValueChange={setDuration} disabled={loadingPricing}>
                    <SelectTrigger className="min-h-[44px] text-sm">
                      <SelectValue placeholder={loadingPricing ? "Loading..." : "Choose"} />
                    </SelectTrigger>
                    <SelectContent>
                      {durationsAvailable.map((d) => (
                        <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                      ))}
                      {durationsAvailable.length === 0 && (
                        <div className="px-2 py-3 text-xs text-muted-foreground">No pricing available</div>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end">
                  <Button className="w-full sm:w-auto min-h-[44px]" onClick={rent} disabled={!duration || buying}>
                    {buying ? "Renting..." : "Rent Number"}
                  </Button>
                </div>
              </div>
            )}

            {balance === 0 && (
              <div className="mt-4 text-[11px] rounded-lg border border-warning/30 bg-warning/10 text-warning-foreground px-3 py-2">
                Provider wallet is empty. Top up the OTPGet account to rent numbers.
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-heading font-semibold text-foreground">Active Rentals</h3>
            <Button size="sm" variant="ghost" onClick={loadRentals} className="gap-1 h-8">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </Button>
          </div>
          {rentals.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-border rounded-xl text-xs text-muted-foreground">
              No active rentals yet.
            </div>
          ) : (
            <div className="grid gap-2">
              {rentals.map((r) => (
                <Card key={r.id} className="dash-card">
                  <CardContent className="p-3">
                    <div className="flex flex-wrap items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-mono text-sm font-semibold text-foreground">+{r.phone_number}</p>
                          <Badge variant="outline" className="text-[10px] uppercase">{r.country_code}</Badge>
                          <Badge variant="outline" className="text-[10px]">{r.server}</Badge>
                          <Badge variant="outline" className={`text-[10px] ${r.status === "active" ? "text-success border-success/25" : ""}`}>
                            {r.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-1">Expires: {r.expiry_time}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => copy(r.phone_number)} className="gap-1">
                          <Copy className="w-3.5 h-3.5" /> Copy
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => loadSms(r.order_id)} className="gap-1">
                          <MessageSquare className="w-3.5 h-3.5" /> Fetch SMS
                        </Button>
                      </div>
                    </div>
                    {messages[r.order_id] && (
                      <div className="mt-3 border-t border-border pt-2 space-y-2">
                        {messages[r.order_id].length === 0 ? (
                          <p className="text-[11px] text-muted-foreground">No messages yet.</p>
                        ) : (
                          messages[r.order_id].map((m, i) => (
                            <div key={i} className="text-[11px] rounded-md bg-muted/40 border border-border px-2 py-1.5">
                              <p className="text-foreground/80">{m.text}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">{m.from} • {m.timestamp}</p>
                            </div>
                          ))
                        )}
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
