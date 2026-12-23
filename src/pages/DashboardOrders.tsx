import { useEffect, useState, useCallback, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabase-paged";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SocialBoostSection from "@/components/SocialBoostSection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue, SelectSeparator } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { ShoppingCart, Plus, ExternalLink, Sparkles, Clock, Shield, TrendingDown, Loader2, AlertTriangle, CheckCircle2, Wallet, ArrowDownLeft, CreditCard, RefreshCw, Pause, Play, X as XIcon, ShieldCheck } from "lucide-react";
import { formatNaira } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { detectCountryFromService, detectAccountType, getUniqueCountries } from "@/lib/country-detect";
import { matchRecommendedService } from "@/lib/service-match";

interface Order {
  id: string;
  service: string;
  platform: string;
  link: string;
  quantity: number;
  cost: number;
  status: string;
  created_at: string;
  boost?: boolean;
  detail?: string;
}
const BOOST_LABELS: Record<string, string> = {
  otp: "OTP Number",
  rental: "Rental Number",
  email: "Temp Email",
  esim: "eSIM",
};

const BOOST_STATUS_MAP: Record<string, string> = {
  waiting: "pending",
  active: "processing",
  received: "completed",
  finished: "completed",
  expired: "cancelled",
};


interface ServiceOption {
  id: string;
  name: string;
  platform: string;
  price: number;
  min_order: number;
  max_order: number;
  description?: string;
  category?: string;
}

interface AIRecommendation {
  service: string;
  quantity: number;
  price: number;
  reason: string;
  quality: string;
  deliveryTime: string;
  refillPolicy: string;
  dropRate: string;
}

interface AIInsights {
  riskLevel: string;
  explanation: string;
  growthTip: string;
}

interface AIResponse {
  platform: string;
  linkType: string;
  recommendations: AIRecommendation[];
  insights: AIInsights;
}

const statusStyles: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/25",
  processing: "bg-info/15 text-info border-info/25",
  completed: "bg-success/15 text-success border-success/25",
  cancelled: "bg-destructive/15 text-destructive border-destructive/25",
  failed: "bg-destructive/15 text-destructive border-destructive/25",
  paused: "bg-muted text-muted-foreground border-border",
  partial: "bg-accent/15 text-accent-foreground border-border",
};

const riskColors: Record<string, string> = {
  low: "text-success",
  medium: "text-warning",
  high: "text-destructive",
};

const PAYSTACK_PUBLIC_KEY = "pk_live_be66bbbba214c5f9b22d736a84b2ec5c7c6cab98";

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

function detectPlatform(link: string): string {
  if (link.includes("instagram.com")) return "instagram";
  if (link.includes("tiktok.com")) return "tiktok";
  if (link.includes("youtube.com") || link.includes("youtu.be")) return "youtube";
  if (link.includes("twitter.com") || link.includes("x.com")) return "twitter";
  if (link.includes("facebook.com") || link.includes("fb.com")) return "facebook";
  if (link.includes("t.me") || link.includes("telegram")) return "telegram";
  return "instagram";
}

// Strip known tracking / referral params from social media links so providers
// receive a clean, canonical URL.
const TRACKING_PARAMS = new Set([
  "s", "si", "t", "feature", "igsh", "igshid", "fbclid", "gclid", "mc_cid", "mc_eid",
  "ref", "ref_src", "ref_url", "_r", "share_id", "share", "_t", "is_from_webapp",
  "sender_device", "sender_web_id", "web_id", "preview_pb", "checksum",
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content",
]);
function cleanSocialLink(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  try {
    const u = new URL(trimmed);
    let changed = false;
    [...u.searchParams.keys()].forEach((k) => {
      if (TRACKING_PARAMS.has(k.toLowerCase()) || k.toLowerCase().startsWith("utm_")) {
        u.searchParams.delete(k);
        changed = true;
      }
    });
    if (!changed) return trimmed;
    const qs = u.searchParams.toString();
    return `${u.origin}${u.pathname}${qs ? `?${qs}` : ""}${u.hash}`.replace(/\/$/, u.pathname.endsWith("/") ? "/" : "");
  } catch {
    return trimmed;
  }
}

export default function DashboardOrders() {
  const { user } = useAuth();
  const { balance, refresh: refreshWallet } = useWallet();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [recentlyAppliedId, setRecentlyAppliedId] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState(1000);
  const [quantityInput, setQuantityInput] = useState("1000");
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");
  const [depositOpen, setDepositOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState("");
  const [depositing, setDepositing] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [policyDontShow, setPolicyDontShow] = useState(false);
  const paystackLoaded = usePaystackScript();
  const [actingOrderId, setActingOrderId] = useState<string | null>(null);
  const [refreshingStatus, setRefreshingStatus] = useState(false);
  const [countryFilter, setCountryFilter] = useState<string>(() => {
    try { return localStorage.getItem("vp_country_filter") || "all"; } catch { return "all"; }
  });
  const [serviceSearch, setServiceSearch] = useState("");
  const [comments, setComments] = useState("");
  const [discount, setDiscount] = useState<{ label: string; discount_percent: number; spend_30d: number }>({
    label: "Standard",
    discount_percent: 0,
    spend_30d: 0,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.functions.invoke("wallet-operations", {
        body: { action: "get_discount" },
      });
      if (active && data && typeof data.discount_percent === "number") {
        setDiscount({
          label: data.label ?? "Standard",
          discount_percent: Number(data.discount_percent) || 0,
          spend_30d: Number(data.spend_30d) || 0,
        });
      }
    })();
    return () => { active = false; };
  }, []);

  // Smart grouping is the default and only sort mode now
  const sortMode = "smart";

  useEffect(() => {
    try { localStorage.setItem("vp_country_filter", countryFilter); } catch {}
  }, [countryFilter]);

  // Load services from DB
  useEffect(() => {
    const loadServices = async () => {
      setServicesLoading(true);
      const data = await fetchAllPaged<any>((from, to) =>
        supabase
          .from("services")
          .select("id, name, platform, price, min_order, max_order, description, category")
          .eq("is_active", true)
          .eq("is_sellable", true)
          .order("sort_order")
          .range(from, to)
      );
      if (data) {
        setServices(data as ServiceOption[]);
        const svcParam = searchParams.get("service");
        if (svcParam && data.length > 0) {
          const match = data.find(
            (s: any) => s.name === svcParam || s.name.toLowerCase().includes(svcParam.toLowerCase())
          );
          if (match) {
            setSelectedServiceId(match.id);
          } else {
            setSelectedServiceId(data[0].id);
          }
        } else if (data.length > 0) {
          setSelectedServiceId(data[0].id);
        }
      }
      setServicesLoading(false);
    };
    loadServices();
  }, [searchParams]);

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const listCost = selectedService ? selectedService.price * (quantity / 1000) : 0;
  const cost = discount.discount_percent > 0
    ? Math.round(listCost * (1 - discount.discount_percent / 100) * 100) / 100
    : listCost;
  const insufficientBalance = balance < cost;
  const shortfall = Math.round((cost - balance) * 100) / 100;
  const suggestedDeposit = Math.max(100, shortfall);


  // Services that need user-supplied text (custom comments, custom mentions, etc.)
  const needsComments = !!selectedService &&
    /custom\s*comment|comment.*custom|\[custom\]|custom\s*(text|mentions?)/i.test(selectedService.name);
  const commentLines = comments.split(/\n/).map((l) => l.trim()).filter(Boolean);

  // Clamp quantity to service limits when service changes
  useEffect(() => {
    if (selectedService) {
      if (quantity < selectedService.min_order) {
        setQuantity(selectedService.min_order);
        setQuantityInput(String(selectedService.min_order));
      }
      if (quantity > selectedService.max_order) {
        setQuantity(selectedService.max_order);
        setQuantityInput(String(selectedService.max_order));
      }
    }
  }, [selectedServiceId]);

  // AI state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiData, setAiData] = useState<AIResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const [smm, boost] = await Promise.all([
      supabase.from("orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("social_boost_orders").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);

    const smmOrders = (smm.data ?? []) as Order[];
    const boostOrders: Order[] = ((boost.data ?? []) as any[]).map((b) => ({
      id: b.id,
      service: b.label || BOOST_LABELS[b.kind as string] || "Social Boost",
      platform: BOOST_LABELS[b.kind as string] || b.kind,
      link: "",
      quantity: 1,
      cost: Number(b.cost_ngn) || 0,
      status: BOOST_STATUS_MAP[b.status as string] || b.status,
      created_at: b.created_at,
      boost: true,
      detail: b.identifier || undefined,
    }));

    setOrders(
      [...smmOrders, ...boostOrders].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    );
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const refreshOrderStatuses = async () => {
    setRefreshingStatus(true);
    try {
      await supabase.functions.invoke("smm-order-route", {
        body: { action: "sync_orders" },
        headers: { "x-cron-source": "provider-status-sync" },
      });
      await loadOrders();
      toast({ title: "Order statuses refreshed" });
    } catch (e: any) {
      toast({ title: "Refresh failed", description: e.message, variant: "destructive" });
    } finally {
      setRefreshingStatus(false);
    }
  };

  const orderAction = async (orderId: string, op: "cancel" | "pause" | "resume") => {
    if (op === "cancel" && !confirm("Cancel this order and refund the cost to your wallet?")) return;
    setActingOrderId(orderId);
    try {
      const { data, error } = await supabase.functions.invoke("smm-order-route", {
        body: { action: "user_order_action", order_id: orderId, op },
      });
      if (error || (data as any)?.error) throw new Error((data as any)?.error || error?.message);
      const labels = { cancel: "cancelled & refunded", pause: "paused", resume: "resumed" } as const;
      toast({ title: `Order ${labels[op]}` });
      await loadOrders();
      if (op === "cancel") refreshWallet();
    } catch (e: any) {
      toast({ title: `Failed to ${op}`, description: e.message, variant: "destructive" });
    } finally {
      setActingOrderId(null);
    }
  };

  // AI recommendation — manual only (button), never auto-fires on typing
  const analyzeLink = async () => {
    if (!link.trim() || link.length < 15 || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const { data, error } = await supabase.functions.invoke("ai-order-recommend", {
        body: { link },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiData(data as AIResponse);
    } catch (err: any) {
      setAiError(err.message || "AI analysis failed");
      setAiData(null);
    } finally {
      setAiLoading(false);
    }
  };

  // Clear stale AI results when the link changes
  useEffect(() => {
    setAiData(null);
    setAiError(null);
  }, [link]);

  const platform = detectPlatform(link);

  // Auto-clean tracking params from pasted link (one-shot per change)
  const [linkCleaned, setLinkCleaned] = useState(false);
  useEffect(() => {
    if (!link) { setLinkCleaned(false); return; }
    const cleaned = cleanSocialLink(link);
    if (cleaned !== link) {
      setLink(cleaned);
      setLinkCleaned(true);
    }
  }, [link]);

  const quantityError = selectedService
    ? quantity < selectedService.min_order
      ? `Minimum quantity is ${selectedService.min_order}`
      : quantity > selectedService.max_order
        ? `Maximum quantity is ${selectedService.max_order}`
        : null
    : null;

  // Keep quantity in sync with the number of comments typed
  useEffect(() => {
    if (!needsComments) return;
    const n = commentLines.length;
    if (n > 0 && n !== quantity) {
      setQuantity(n);
      setQuantityInput(String(n));
    }
  }, [comments, needsComments]);

  // Reset the comment box when switching services
  useEffect(() => { setComments(""); }, [selectedServiceId]);

  const commentsError = needsComments
    ? commentLines.length === 0
      ? "Enter at least one comment (one per line)"
      : selectedService && commentLines.length < selectedService.min_order
        ? `Enter at least ${selectedService.min_order} comments`
        : selectedService && commentLines.length > selectedService.max_order
          ? `Maximum ${selectedService.max_order} comments`
          : null
    : null;

  const placeOrder = () => {
    // Pre-validate before showing the policy modal
    if (!user || !link.trim()) {
      toast({ title: "Please enter a link", variant: "destructive" });
      return;
    }
    if (!selectedService) {
      toast({ title: "Please select a service", variant: "destructive" });
      return;
    }
    if (quantityError) {
      toast({ title: "Invalid quantity", description: quantityError, variant: "destructive" });
      return;
    }
    if (commentsError) {
      toast({ title: "Comments required", description: commentsError, variant: "destructive" });
      return;
    }
    if (insufficientBalance) {
      toast({
        title: "Insufficient balance",
        description: `You need ${formatNaira(cost)} but only have ${formatNaira(balance)}.`,
        variant: "destructive",
      });
      return;
    }
    // Show social media policy unless user opted out
    try {
      if (localStorage.getItem("vp_skip_order_policy") === "1") {
        executePlaceOrder();
        return;
      }
    } catch {}
    setPolicyDontShow(false);
    setPolicyOpen(true);
  };

  const executePlaceOrder = async () => {
    if (!user || !selectedService) return;
    setSubmitting(true);

    try {
      const { data, error: fnError } = await supabase.functions.invoke("wallet-operations", {
        body: {
          action: "place_order",
          service: selectedService.name,
          service_id: selectedService.id,
          platform: selectedService.platform || platform,
          link,
          quantity,
          comments: needsComments ? commentLines.join("\n") : undefined,
          cost, // sent for reference but backend recalculates
        },
      });

      if (fnError) {
        // Surface the real backend message instead of "non-2xx status code"
        let detail = fnError.message;
        try {
          const ctx: any = (fnError as any).context;
          if (ctx && typeof ctx.json === "function") {
            const parsed = await ctx.json();
            if (parsed?.error) detail = parsed.error;
          }
        } catch { /* keep default message */ }
        throw new Error(detail);
      }
      if (data?.error) {
        // If insufficient balance returned with details, show deposit option
        if (data?.shortfall) {
          toast({
            title: "Insufficient balance",
            description: `You need ${formatNaira(data.required)} more. Shortfall: ${formatNaira(data.shortfall)}`,
            variant: "destructive",
          });
          return;
        }
        throw new Error(data.error);
      }

      if (data?.routed) {
        toast({
          title: "Order placed & routed! ✅",
          description: `Routed to provider. ${formatNaira(cost)} deducted.`,
        });
      } else {
        toast({ title: "Order placed!", description: `${formatNaira(cost)} deducted from wallet.` });
      }

      setLink("");
      {
        const reset = selectedService?.min_order || 1000;
        setQuantity(reset);
        setQuantityInput(String(reset));
      }
      setAiData(null);
    } catch (err: any) {
      toast({ title: "Order failed", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
      loadOrders();
      refreshWallet();
    }
  };

  const applyRecommendation = (rec: AIRecommendation) => {
    const result = matchRecommendedService(rec, services, platform);
    if (result.service) {
      setSelectedServiceId(result.service.id);
      setRecentlyAppliedId(result.service.id);
      setQuantity(result.quantity);
      setQuantityInput(String(result.quantity));
      toast({ title: "Service applied", description: result.service.name });
      // Clear the highlight after a few seconds
      window.setTimeout(() => {
        setRecentlyAppliedId((curr) => (curr === result.service!.id ? null : curr));
      }, 5000);
    } else {
      setQuantity(result.quantity);
      setQuantityInput(String(result.quantity));
      toast({
        title: "No matching service found",
        description: "Pick one manually from the dropdown.",
        variant: "destructive",
      });
    }
  };

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  // Precompute country/account-type detection once per service (heavy regex work)
  const meta = useMemo(() => {
    const m = new Map<string, { country: ReturnType<typeof detectCountryFromService>; account: ReturnType<typeof detectAccountType>; search: string }>();
    for (const s of services) {
      m.set(s.id, {
        country: detectCountryFromService(s.name, s.description, s.category),
        account: detectAccountType(s.name, s.description, s.category),
        search: `${s.name} ${s.description ?? ""} ${s.category ?? ""}`.toLowerCase(),
      });
    }
    return m;
  }, [services]);

  const basePlatformServices = useMemo(
    () => (link.trim() ? services.filter((s) => s.platform === platform) : services),
    [services, link, platform]
  );

  // Available countries within current platform scope + counts
  const { availableCountries, countryCounts, hasUnrecognized } = useMemo(() => {
    const counts = new Map<string, number>();
    let unrec = false;
    for (const s of basePlatformServices) {
      const c = meta.get(s.id)?.country;
      if (!c) { unrec = true; continue; }
      counts.set(c.code, (counts.get(c.code) || 0) + 1);
    }
    const list = getUniqueCountries(
      basePlatformServices.map((s) => `${s.name} ${s.description ?? ""} ${s.category ?? ""}`)
    );
    return { availableCountries: list, countryCounts: counts, hasUnrecognized: unrec };
  }, [basePlatformServices, meta]);

  // Apply country filter
  const filteredByCountry = useMemo(
    () =>
      basePlatformServices.filter((s) => {
        if (countryFilter === "all") return true;
        const c = meta.get(s.id)?.country;
        if (countryFilter === "unrecognized") return !c;
        return c?.code === countryFilter;
      }),
    [basePlatformServices, countryFilter, meta]
  );

  // Search filter
  const searchedServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return filteredByCountry;
    return filteredByCountry.filter((s) => meta.get(s.id)?.search.includes(q));
  }, [filteredByCountry, serviceSearch, meta]);

  // Smart sort: group by country, "Unrecognized" last
  const platformServices = useMemo(
    () =>
      [...searchedServices].sort((a, b) => {
        const ca = meta.get(a.id)?.country;
        const cb = meta.get(b.id)?.country;
        if (ca && !cb) return -1;
        if (!ca && cb) return 1;
        if (ca && cb && ca.code !== cb.code) return ca.label.localeCompare(cb.label);
        return a.name.localeCompare(b.name);
      }),
    [searchedServices, meta]
  );

  // Only render a slice: thousands of options freeze the dropdown on mobile
  const VISIBLE_LIMIT = 120;
  const visibleServices = useMemo(
    () => platformServices.slice(0, VISIBLE_LIMIT),
    [platformServices]
  );
  const hiddenCount = platformServices.length - visibleServices.length;


  // Auto-reset country filter if it isn't available within current platform scope
  useEffect(() => {
    if (countryFilter === "all") return;
    if (countryFilter === "unrecognized") {
      const hasUnrec = basePlatformServices.some(
        (s) => !detectCountryFromService(s.name, s.description, s.category)
      );
      if (!hasUnrec) setCountryFilter("all");
      return;
    }
    const exists = availableCountries.some((c) => c.code === countryFilter);
    if (!exists) setCountryFilter("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [platform, services.length]);

  // Inline deposit handler
  const handleDeposit = async () => {
    const amount = parseFloat(depositAmount);
    if (!user || isNaN(amount) || amount < 100) {
      toast({ title: "Minimum deposit is ₦100", variant: "destructive" });
      return;
    }
    if (!paystackLoaded) {
      toast({ title: "Payment system loading...", variant: "destructive" });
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
      if (error || data?.error) throw new Error(data?.error || error?.message || "Failed");
      setDepositOpen(false);

      const handler = (window as any).PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: user.email,
        amount: Math.round(amount * 100),
        currency: "NGN",
        ref: data.reference,
        onClose: () => {
          setDepositing(false);
          toast({ title: "Payment cancelled" });
        },
        callback: (response: { reference: string }) => {
          supabase.functions.invoke("paystack-payment", {
            body: { action: "verify", reference: response.reference },
          }).then(({ data: v }) => {
            if (v?.status === "success") {
              toast({ title: "Deposit successful! 🎉", description: `${formatNaira(v.amount)} added to wallet.` });
            }
          }).finally(() => {
            setDepositing(false);
            setDepositAmount("");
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

  return (
    <DashboardLayout title="Orders">
      {/* Social Boost quick access */}
      <SocialBoostSection compact className="mb-4" />

      {/* Smart Order Form */}
      <Card className="dash-card mb-6 border-border/60 shadow-sm overflow-hidden">
        <CardHeader className="p-4 sm:p-6 pb-3 sm:pb-3 border-b border-border/50 bg-muted/20">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 shrink-0 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
                <Plus className="w-4 h-4 text-primary" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-base font-heading truncate">Smart Order</CardTitle>
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">Paste a link, pick a service, order in seconds.</p>
              </div>
            </div>
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary gap-1 hidden sm:inline-flex shrink-0">
              <Sparkles className="w-2.5 h-2.5" /> AI-Powered
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-4 sm:pt-5 box-border">
          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-12 lg:gap-4">
            {/* Step 1 */}
            <div className="min-w-0 lg:col-span-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold">1</span>
                <label className="text-sm font-semibold text-foreground">Paste your link</label>
              </div>
              <Input
                placeholder="https://instagram.com/user"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="text-sm min-h-[44px] w-full"
              />
              {link.trim().length >= 15 && !aiData && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={analyzeLink}
                  disabled={aiLoading}
                  className="mt-2 gap-1.5 text-xs"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-primary" />}
                  {aiLoading ? "Analyzing..." : "Analyze with AI"}
                </Button>
              )}
              {link && (
                <div className="mt-1.5 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                    <p className="text-[10px] text-primary font-medium capitalize">Detected: {platform}</p>
                    {aiLoading && <Loader2 className="w-2.5 h-2.5 text-primary animate-spin ml-1" />}
                  </div>
                  {linkCleaned && (
                    <p className="text-[10px] text-success flex items-center gap-1">
                      <CheckCircle2 className="w-2.5 h-2.5" /> Tracking parameters removed
                    </p>
                  )}
                  <p className="text-[10px] text-muted-foreground/70">
                    Tip: remove any tracking like <span className="font-mono">?s=20</span> for a clean link.
                  </p>
                </div>
              )}
            </div>
            {/* Step 2 */}
            <div className="min-w-0 lg:col-span-5">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold">2</span>
                <label className="text-sm font-semibold text-foreground">Service</label>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <Select value={countryFilter} onValueChange={setCountryFilter}>
                  <SelectTrigger className="text-xs min-h-[44px] flex-1 min-w-0">
                    <SelectValue placeholder="Filter by country" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">🌐 All countries ({basePlatformServices.length})</SelectItem>
                    {availableCountries.length === 0 && (
                      <SelectItem value="__none__" disabled>
                        No country tags detected
                      </SelectItem>
                    )}
                    {availableCountries.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.flag} {c.label} ({countryCounts.get(c.code) || 0})
                      </SelectItem>
                    ))}
                    {hasUnrecognized && (
                      <SelectItem value="unrecognized">
                        ❔ Other / Untargeted
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {countryFilter !== "all" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="min-h-[44px] px-3 text-xs shrink-0"
                    onClick={() => setCountryFilter("all")}
                  >
                    Clear
                  </Button>
                )}
              </div>
              <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                <SelectTrigger className="text-sm min-h-[56px] w-full h-auto py-2 items-start [&>span]:line-clamp-none">
                  {selectedService ? (
                    <span className="flex flex-col items-start text-left w-full min-w-0 gap-0.5">
                      <span className="text-sm font-medium text-foreground break-words whitespace-normal leading-snug w-full line-clamp-2 lg:line-clamp-2">
                        {selectedService.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatNaira(selectedService.price)}/1K
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">{platformServices.length ? "Select service" : "No services match"}</span>
                  )}
                </SelectTrigger>
                <SelectContent
                  position="popper"
                  className="w-[var(--radix-select-trigger-width)] lg:w-[min(640px,90vw)] lg:min-w-[var(--radix-select-trigger-width)] max-h-[60vh] overflow-y-auto z-[999] [-webkit-overflow-scrolling:touch] [&_[role=option]]:whitespace-normal [&_[role=option]]:break-words [&_[role=option]]:py-3 [&_[role=option]]:pr-3 [&_[role=option]]:min-h-[48px] [&_[role=option]>span:last-child]:whitespace-normal [&_[role=option]>span:last-child]:break-words"
                >
                  <div className="sticky top-0 z-10 bg-popover p-2 border-b border-border">
                    <Input
                      placeholder="Search services..."
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      onKeyDown={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="text-sm min-h-[40px] w-full box-border"
                    />
                  </div>
                  {(() => {
                    const renderItem = (s: ServiceOption) => {
                    const m = meta.get(s.id);
                    const c = m?.country;
                    const at = m?.account ?? { type: "unknown" as const, label: "" };
                    const isRecent = recentlyAppliedId === s.id;
                    return (
                      <SelectItem
                        key={s.id}
                        value={s.id}
                        className={isRecent ? "bg-primary/10 ring-1 ring-primary/40 data-[highlighted]:bg-primary/15" : ""}
                      >
                        <span className="flex flex-col gap-1 w-full whitespace-normal break-words">
                          <span className="flex items-start gap-1.5 flex-wrap">
                            {c && <span aria-hidden>{c.flag}</span>}
                            <span className="whitespace-normal break-words leading-snug">{s.name}</span>
                            {isRecent && (
                              <span className="text-[9px] px-1 rounded border border-primary/40 text-primary bg-primary/10 shrink-0">
                                AI pick
                              </span>
                            )}
                            {at.type !== "unknown" && (
                              <span className={`text-[9px] px-1 rounded border shrink-0 ${at.type === "real" ? "border-success/40 text-success" : at.type === "bot" ? "border-destructive/40 text-destructive" : "border-warning/40 text-warning"}`}>
                                {at.label}
                              </span>
                            )}
                          </span>
                          <span className="text-xs text-muted-foreground">{formatNaira(s.price)}/1K</span>
                        </span>
                      </SelectItem>
                    );
                    };
                    if (servicesLoading) {
                      return (
                        <div className="px-3 py-6 text-center space-y-2">
                          <Loader2 className="w-4 h-4 animate-spin text-primary mx-auto" />
                          <p className="text-xs text-muted-foreground">Loading services…</p>
                        </div>
                      );
                    }
                    if (platformServices.length === 0) {
                      return (
                        <div className="px-3 py-6 text-center space-y-2">
                          <AlertTriangle className="w-5 h-5 text-muted-foreground/60 mx-auto" />
                          <p className="text-xs font-medium text-foreground">No services available</p>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {serviceSearch
                              ? "No services match your search. Try a different keyword."
                              : countryFilter !== "all"
                                ? "No services in this country for the detected platform."
                                : "Try pasting a different link or check back soon while we add more services."}
                          </p>
                          {(serviceSearch || countryFilter !== "all") && (
                            <button
                              type="button"
                              className="text-[11px] text-primary underline"
                              onClick={() => {
                                setServiceSearch("");
                                setCountryFilter("all");
                              }}
                            >
                              Clear filters
                            </button>
                          )}
                        </div>
                      );
                    }
                    const moreNote = hiddenCount > 0 ? (
                      <div key="more-note" className="px-3 py-3 text-center text-[11px] text-muted-foreground border-t border-border">
                        Showing first {visibleServices.length} of {platformServices.length}. Use search or the country filter to narrow down.
                      </div>
                    ) : null;
                    if (sortMode !== "smart") {
                      return [...visibleServices.map(renderItem), moreNote];
                    }
                    // Group by country for smart sorting
                    const groups = new Map<string, { label: string; flag: string; items: ServiceOption[] }>();
                    const unrecognized: ServiceOption[] = [];
                    for (const s of visibleServices) {
                      const c = meta.get(s.id)?.country;
                      if (!c) { unrecognized.push(s); continue; }
                      if (!groups.has(c.code)) groups.set(c.code, { label: c.label, flag: c.flag, items: [] });
                      groups.get(c.code)!.items.push(s);
                    }
                    const sortedGroups = Array.from(groups.values()).sort((a, b) => a.label.localeCompare(b.label));
                    const nodes: React.ReactNode[] = [];
                    sortedGroups.forEach((g, idx) => {
                      if (idx > 0) nodes.push(<SelectSeparator key={`sep-${g.label}`} />);
                      nodes.push(
                        <SelectGroup key={`grp-${g.label}`}>
                          <SelectLabel className="text-[10px] uppercase tracking-wide text-muted-foreground/80 font-semibold">
                            <span className="inline-flex items-center gap-1.5">
                              <span aria-hidden>{g.flag}</span> {g.label}
                              <span className="text-muted-foreground/50 normal-case tracking-normal">({g.items.length})</span>
                            </span>
                          </SelectLabel>
                          {g.items.map(renderItem)}
                        </SelectGroup>
                      );
                    });
                    if (unrecognized.length) {
                      if (nodes.length) nodes.push(<SelectSeparator key="sep-unrec" />);
                      nodes.push(
                        <SelectGroup key="grp-unrec">
                          <SelectLabel className="text-[10px] uppercase tracking-wide text-muted-foreground/80 font-semibold">
                            <span className="inline-flex items-center gap-1.5">
                              <span aria-hidden>❔</span> Unrecognized
                              <span className="text-muted-foreground/50 normal-case tracking-normal">({unrecognized.length})</span>
                            </span>
                          </SelectLabel>
                          {unrecognized.map(renderItem)}
                        </SelectGroup>
                      );
                    }
                    if (moreNote) nodes.push(moreNote);
                    return nodes;
                  })()}
                </SelectContent>

              </Select>
              {selectedService && (() => {
                const c = detectCountryFromService(selectedService.name, selectedService.description, selectedService.category);
                const at = detectAccountType(selectedService.name, selectedService.description, selectedService.category);
                if (!c && at.type === "unknown") return null;
                return (
                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                    {c && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md border border-border bg-muted/40 text-foreground">
                        <span aria-hidden>{c.flag}</span> {c.label}
                      </span>
                    )}
                    {at.type !== "unknown" && (
                      <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md border ${
                        at.type === "real"
                          ? "border-success/40 text-success bg-success/10"
                          : at.type === "bot"
                            ? "border-destructive/40 text-destructive bg-destructive/10"
                            : "border-warning/40 text-warning bg-warning/10"
                      }`}>
                        <ShieldCheck className="w-2.5 h-2.5" /> {at.label}
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>
            {/* Step 3 */}
            <div className="min-w-0 lg:col-span-2">
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold">3</span>
                <label className="text-sm font-semibold text-foreground">Quantity</label>
                {selectedService && <span className="text-xs text-muted-foreground font-normal">({selectedService.min_order.toLocaleString()}–{selectedService.max_order.toLocaleString()})</span>}
              </div>
              <Input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={quantityInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  // allow empty + digits only while typing; do NOT clamp/format here
                  if (raw === "" || /^\d+$/.test(raw)) {
                    setQuantityInput(raw);
                    if (raw !== "") setQuantity(Number(raw));
                  }
                }}
                onBlur={() => {
                  // validate & clamp on blur only
                  const n = parseInt(quantityInput, 10);
                  if (isNaN(n)) {
                    const fallback = selectedService?.min_order || 100;
                    setQuantity(fallback);
                    setQuantityInput(String(fallback));
                    return;
                  }
                  let clamped = n;
                  if (selectedService) {
                    if (n < selectedService.min_order) clamped = selectedService.min_order;
                    else if (n > selectedService.max_order) clamped = selectedService.max_order;
                  }
                  setQuantity(clamped);
                  setQuantityInput(String(clamped));
                }}
                className={`text-base min-h-[44px] w-full font-semibold ${quantityError ? "border-destructive" : ""}`}
                min={selectedService?.min_order || 100}
                max={selectedService?.max_order || 100000}
              />
              {quantityError && (
                <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {quantityError}
                </p>
              )}

              {needsComments && (
                <div className="mt-4">
                  <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                    <label className="text-sm font-semibold text-foreground">Your comments (1 per line)</label>
                    <span className="text-xs text-muted-foreground">
                      {commentLines.length} comment{commentLines.length === 1 ? "" : "s"}
                    </span>
                  </div>
                  <textarea
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    rows={6}
                    placeholder={"Nice post 🔥\nLove this content\nKeep it up!"}
                    className={`w-full rounded-xl border bg-background px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 resize-y min-h-[120px] ${commentsError ? "border-destructive" : "border-border"}`}
                  />
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    This service delivers your exact comments. The quantity updates automatically to match the number of lines.
                  </p>
                  {commentsError && (
                    <p className="text-xs text-destructive mt-1.5 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> {commentsError}
                    </p>
                  )}
                </div>
              )}
            </div>
            {/* Step 4 */}
            <div className="flex flex-col min-w-0 lg:col-span-2">
              <div className="flex items-center gap-2 mb-2">
                <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold">4</span>
                <label className="text-sm font-semibold text-foreground">Total cost</label>
              </div>
              <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-muted/30 to-muted/10 p-3 sm:p-4 flex flex-col gap-3">
                <div>
                  <span className="block text-2xl lg:text-xl xl:text-2xl font-heading font-bold text-primary leading-tight break-words">{formatNaira(cost)}</span>
                  {discount.discount_percent > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      <span className="line-through">{formatNaira(listCost)}</span>{" "}
                      <span className="font-semibold text-success">{discount.label} tier &minus;{discount.discount_percent}%</span>
                    </p>
                  )}

                  <div className="flex items-center gap-1.5 mt-2">
                    <Wallet className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <span className={`text-xs font-medium ${insufficientBalance ? "text-destructive" : "text-success"}`}>
                      Balance: {formatNaira(balance)}
                    </span>
                  </div>
                  {insufficientBalance && (
                    <p className="text-xs text-destructive mt-1.5 font-medium flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3 shrink-0" /> Need {formatNaira(cost - balance)} more
                    </p>
                  )}
                </div>
                {insufficientBalance ? (
                  <Button variant="destructive" onClick={() => setDepositOpen(true)} className="w-full gap-1.5 min-h-[48px] text-sm font-semibold">
                    <ArrowDownLeft className="w-4 h-4" /> Deposit Now
                  </Button>
                ) : (
                  <Button onClick={placeOrder} disabled={submitting || !!quantityError} className="w-full min-h-[48px] text-sm font-semibold gap-1.5">
                    {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" /> Placing...</>) : (<><ShoppingCart className="w-4 h-4" /> Place Order</>)}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* AI Recommendations Panel */}
          <AnimatePresence>
            {(aiData || aiLoading || aiError) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-4 pt-4 border-t border-border/40 overflow-hidden"
              >
                {aiLoading && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    Analyzing link with AI...
                  </div>
                )}

                {aiError && (
                  <div className="flex items-center gap-2 text-xs text-destructive">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    {aiError}
                  </div>
                )}

                {aiData && (
                  <div className="space-y-3">
                    <div className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 border border-border/30">
                      <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-semibold">AI Analysis</span>
                          <Badge variant="outline" className={`text-[9px] ${riskColors[aiData.insights?.riskLevel || "low"]}`}>
                            {aiData.insights?.riskLevel || "low"} risk
                          </Badge>
                          <Badge variant="outline" className="text-[9px] text-muted-foreground">{aiData.linkType}</Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">{aiData.insights?.explanation}</p>
                        {aiData.insights?.growthTip && (
                          <p className="text-[11px] text-primary mt-1 font-medium">💡 {aiData.insights.growthTip}</p>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-[10px] text-muted-foreground font-medium mb-2">Recommended Services</p>
                      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {aiData.recommendations?.map((rec, i) => (
                          <button
                            key={i}
                            onClick={() => applyRecommendation(rec)}
                            className="text-left p-3 rounded-lg border border-border/30 bg-card/50 hover:border-primary/40 hover:bg-primary/5 transition-all group"
                          >
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="text-xs font-semibold truncate">{rec.service}</span>
                              <span className="text-xs font-bold text-primary">{formatNaira(rec.price)}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mb-2 line-clamp-2">{rec.reason}</p>
                            <div className="flex flex-wrap gap-1.5">
                              <span className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground">
                                <Clock className="w-2.5 h-2.5" /> {rec.deliveryTime}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground">
                                <Shield className="w-2.5 h-2.5" /> {rec.refillPolicy}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-[9px] text-muted-foreground">
                                <TrendingDown className="w-2.5 h-2.5" /> {rec.dropRate}
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-1 text-[9px] text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                              <CheckCircle2 className="w-2.5 h-2.5" /> Click to apply
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <div className="flex gap-2 flex-wrap">
          {["all", "pending", "processing", "paused", "completed", "partial", "failed", "cancelled"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filter === s ? "default" : "outline"}
              className="text-xs capitalize"
              onClick={() => setFilter(s)}
            >
              {s}
            </Button>
          ))}
        </div>
        <Button
          size="sm"
          variant="outline"
          className="text-xs gap-1.5"
          onClick={refreshOrderStatuses}
          disabled={refreshingStatus}
        >
          <RefreshCw className={`w-3 h-3 ${refreshingStatus ? "animate-spin" : ""}`} />
          Refresh statuses
        </Button>
      </div>

      {/* Orders List */}
      <Card className="dash-card">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No orders found</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((order, i) => {
                const isInFlight = !order.boost && ["pending", "processing", "in_progress"].includes(order.status);
                const isPaused = !order.boost && order.status === "paused";
                const canCancel = isInFlight || isPaused;
                const acting = actingOrderId === order.id;
                return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between gap-3 p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{order.service}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-[9px] capitalize">{order.platform}</Badge>
                      {order.boost ? (
                        order.detail && (
                          <span className="text-[10px] text-muted-foreground font-mono truncate">{order.detail}</span>
                        )
                      ) : (
                        <>
                          <span className="text-[10px] text-muted-foreground">{order.quantity.toLocaleString()} units</span>
                          <a href={order.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary flex items-center gap-0.5 hover:underline">
                            <ExternalLink className="w-2.5 h-2.5" /> Link
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold">{formatNaira(order.cost)}</span>
                    <Badge className={`text-[9px] capitalize ${statusStyles[order.status] || ""}`}>
                      {order.status}
                    </Badge>
                    <div className="flex items-center gap-1">
                      {isInFlight && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          title="Pause"
                          disabled={acting}
                          onClick={() => orderAction(order.id, "pause")}
                        >
                          {acting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Pause className="w-3 h-3" />}
                        </Button>
                      )}
                      {isPaused && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0"
                          title="Resume"
                          disabled={acting}
                          onClick={() => orderAction(order.id, "resume")}
                        >
                          {acting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                        </Button>
                      )}
                      {canCancel && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          title="Cancel & refund"
                          disabled={acting}
                          onClick={() => orderAction(order.id, "cancel")}
                        >
                          {acting ? <Loader2 className="w-3 h-3 animate-spin" /> : <XIcon className="w-3 h-3" />}
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Social Media Policy Confirmation */}
      <Dialog open={policyOpen} onOpenChange={setPolicyOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              Social Media Policy
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-1">
            <div className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-2">
              <p className="text-xs text-foreground/90 leading-relaxed">
                By placing this order, you confirm that:
              </p>
              <ul className="text-xs text-muted-foreground space-y-1.5 list-disc pl-4">
                <li>Your link is <span className="text-foreground">public</span> and not private or restricted.</li>
                <li>You will not change your username or delete the post during delivery.</li>
                <li>The action &amp; content complies with the platform's terms of service.</li>
                <li>Refunds are not issued for drops caused by the platform after delivery.</li>
              </ul>
            </div>
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <Checkbox
                checked={policyDontShow}
                onCheckedChange={(c) => setPolicyDontShow(!!c)}
                id="policy-skip"
              />
              <span className="text-xs text-muted-foreground">Don't show this message again</span>
            </label>
            <div className="flex gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => setPolicyOpen(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="flex-1 gap-1"
                disabled={submitting}
                onClick={() => {
                  if (policyDontShow) {
                    try { localStorage.setItem("vp_skip_order_policy", "1"); } catch {}
                  }
                  setPolicyOpen(false);
                  executePlaceOrder();
                }}
              >
                {submitting ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Placing...</> : <>I Agree & Continue</>}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Inline Deposit Modal */}
      <Dialog open={depositOpen} onOpenChange={setDepositOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Deposit Funds</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <p className="text-xs text-muted-foreground">
              You need <span className="font-semibold text-destructive">{formatNaira(cost - balance)}</span> more to place this order.
            </p>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">Amount (NGN)</label>
              <Input
                type="number"
                placeholder="1000"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                min={100}
                step={0.01}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[500, 1000, 2000, 5000].map((preset) => (
                <Button
                  key={preset}
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={() => setDepositAmount(String(preset))}
                >
                  {formatNaira(preset)}
                </Button>
              ))}
            </div>
            {/* Suggest the shortfall amount */}
            {cost > balance && (
              <Button
                size="sm"
                variant="secondary"
                className="w-full text-xs"
                onClick={() => setDepositAmount(suggestedDeposit.toFixed(2))}
              >
                {shortfall < 100 ? "Minimum deposit" : "Deposit exact shortfall"} {formatNaira(suggestedDeposit)}
              </Button>
            )}
            <Button
              onClick={handleDeposit}
              disabled={depositing || !paystackLoaded}
              className="w-full gap-2"
            >
              {depositing ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Processing...</>
              ) : (
                <><CreditCard className="w-4 h-4" /> Pay {formatNaira(parseFloat(depositAmount || "0"))} with Paystack</>
              )}
            </Button>
            <div className="flex items-center justify-center gap-1.5 text-[10px] text-muted-foreground">
              <Shield className="w-3 h-3" />
              Secured by Paystack · Card, Bank, USSD
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
}
