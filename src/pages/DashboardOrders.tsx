import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import { useSearchParams } from "react-router-dom";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Plus, ExternalLink, Sparkles, Clock, Shield, TrendingDown, Loader2, AlertTriangle, CheckCircle2, Wallet } from "lucide-react";
import { formatNaira } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

interface Order {
  id: string;
  service: string;
  platform: string;
  link: string;
  quantity: number;
  cost: number;
  status: string;
  created_at: string;
}

interface ServiceOption {
  id: string;
  name: string;
  platform: string;
  price: number;
  min_order: number;
  max_order: number;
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
};

const riskColors: Record<string, string> = {
  low: "text-success",
  medium: "text-warning",
  high: "text-destructive",
};

function detectPlatform(link: string): string {
  if (link.includes("instagram.com")) return "instagram";
  if (link.includes("tiktok.com")) return "tiktok";
  if (link.includes("youtube.com") || link.includes("youtu.be")) return "youtube";
  if (link.includes("twitter.com") || link.includes("x.com")) return "twitter";
  if (link.includes("facebook.com") || link.includes("fb.com")) return "facebook";
  if (link.includes("t.me") || link.includes("telegram")) return "telegram";
  return "instagram";
}

export default function DashboardOrders() {
  const { user } = useAuth();
  const { balance, refresh: refreshWallet } = useWallet();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState(1000);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");

  // Load services from DB
  useEffect(() => {
    const loadServices = async () => {
      const { data } = await supabase
        .from("services")
        .select("id, name, platform, price, min_order, max_order")
        .eq("is_active", true)
        .order("sort_order");
      if (data) {
        setServices(data as ServiceOption[]);
        // Pre-select from query params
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
    };
    loadServices();
  }, [searchParams]);

  const selectedService = services.find((s) => s.id === selectedServiceId);
  const cost = selectedService ? selectedService.price * (quantity / 1000) : 0;

  // AI state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiData, setAiData] = useState<AIResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (data) setOrders(data as Order[]);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  // Debounced AI recommendation fetch
  useEffect(() => {
    if (!link.trim() || link.length < 15) {
      setAiData(null);
      setAiError(null);
      return;
    }
    const timer = setTimeout(async () => {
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
    }, 800);
    return () => clearTimeout(timer);
  }, [link]);

  const platform = detectPlatform(link);

  const placeOrder = async () => {
    if (!user || !link.trim()) {
      toast({ title: "Please enter a link", variant: "destructive" });
      return;
    }
    if (!selectedService) {
      toast({ title: "Please select a service", variant: "destructive" });
      return;
    }
    if (quantity < selectedService.min_order || quantity > selectedService.max_order) {
      toast({
        title: "Invalid quantity",
        description: `Must be between ${selectedService.min_order} and ${selectedService.max_order}`,
        variant: "destructive",
      });
      return;
    }
    if (balance < cost) {
      toast({
        title: "Insufficient balance",
        description: `You need ${formatNaira(cost)} but only have ${formatNaira(balance)}. Please deposit funds first.`,
        variant: "destructive",
      });
      return;
    }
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
          cost,
        },
      });

      if (fnError) throw fnError;
      if (data?.error) throw new Error(data.error);

      if (data?.routed) {
        toast({
          title: "Order placed & routed!",
          description: `Routed to provider. ${formatNaira(cost)} deducted.`,
        });
      } else {
        toast({ title: "Order placed!", description: `${formatNaira(cost)} deducted from wallet.` });
      }
    } catch (err: any) {
      toast({ title: "Order failed", description: err.message, variant: "destructive" });
    }

    setSubmitting(false);
    setLink("");
    setQuantity(1000);
    setAiData(null);
    loadOrders();
    refreshWallet();
  };

  const applyRecommendation = (rec: AIRecommendation) => {
    const match = services.find(
      (s) => s.name.toLowerCase().includes(rec.service.toLowerCase()) ||
             rec.service.toLowerCase().includes(s.name.toLowerCase())
    );
    if (match) setSelectedServiceId(match.id);
    setQuantity(rec.quantity);
  };

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  // Filter services by detected platform
  const platformServices = link.trim()
    ? services.filter((s) => s.platform === platform)
    : services;

  return (
    <DashboardLayout title="Orders">
      {/* Smart Order Form */}
      <Card className="dash-card mb-6">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm">Smart Order</CardTitle>
            <Badge variant="outline" className="text-[10px] border-primary/30 text-primary gap-1">
              <Sparkles className="w-2.5 h-2.5" /> AI-Powered
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Paste your link</label>
              <Input
                placeholder="https://instagram.com/user"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="text-xs"
              />
              {link && (
                <div className="flex items-center gap-1 mt-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  <p className="text-[10px] text-primary font-medium">Detected: {platform}</p>
                  {aiLoading && <Loader2 className="w-2.5 h-2.5 text-primary animate-spin ml-1" />}
                </div>
              )}
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Service</label>
              <Select value={selectedServiceId} onValueChange={setSelectedServiceId}>
                <SelectTrigger className="text-xs"><SelectValue placeholder="Select service" /></SelectTrigger>
                <SelectContent>
                  {platformServices.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} — {formatNaira(s.price)}/1K
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">
                Quantity {selectedService && <span className="text-muted-foreground/60">({selectedService.min_order}–{selectedService.max_order})</span>}
              </label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="text-xs"
                min={selectedService?.min_order || 100}
                max={selectedService?.max_order || 100000}
              />
            </div>
            <div className="flex flex-col">
              <label className="text-[10px] text-muted-foreground mb-1 block">Cost</label>
              <div className="flex items-center gap-2 flex-1">
                <div>
                  <span className="text-lg font-heading font-bold text-primary">{formatNaira(cost)}</span>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Wallet className="w-2.5 h-2.5 text-muted-foreground" />
                    <span className={`text-[9px] font-medium ${balance >= cost ? "text-success" : "text-destructive"}`}>
                      Balance: {formatNaira(balance)}
                    </span>
                  </div>
                </div>
                <Button size="sm" onClick={placeOrder} disabled={submitting || balance < cost} className="ml-auto">
                  {submitting ? "Placing..." : balance < cost ? "Insufficient" : "Place Order"}
                </Button>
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
      <div className="flex gap-2 mb-4 flex-wrap">
        {["all", "pending", "processing", "completed", "cancelled"].map((s) => (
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
              {filtered.map((order, i) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{order.service}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground">{order.platform}</span>
                      <span className="text-[10px] text-muted-foreground">·</span>
                      <span className="text-[10px] text-muted-foreground">{order.quantity} units</span>
                      <a href={order.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold">{formatNaira(order.cost)}</span>
                    <Badge variant="outline" className={`text-[10px] ${statusStyles[order.status] || ""}`}>
                      {order.status}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground hidden sm:block">
                      {new Date(order.created_at).toLocaleDateString()}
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
