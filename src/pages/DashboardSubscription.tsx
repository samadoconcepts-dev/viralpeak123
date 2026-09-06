import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, Crown, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  is_highlighted: boolean;
  badge: string | null;
  features: string[];
  cta_text: string;
  sort_order: number;
}

interface Subscription {
  id: string;
  plan_id: string | null;
  plan_name: string;
  status: string;
  billing_period: string;
  amount: number;
  auto_renew: boolean;
  started_at: string | null;
  current_period_end: string | null;
  last_error: string | null;
}

const statusStyles: Record<string, string> = {
  active: "bg-success/15 text-success border-success/25",
  cancelled: "bg-warning/15 text-warning border-warning/25",
  expired: "bg-muted text-muted-foreground border-border",
  pending: "bg-warning/15 text-warning border-warning/25",
  failed: "bg-destructive/15 text-destructive border-destructive/25",
};

const fmtDate = (v: string | null) =>
  v ? new Date(v).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "-";

export default function DashboardSubscription() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [sub, setSub] = useState<Subscription | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [annual, setAnnual] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  const loadSubscription = useCallback(async () => {
    const { data } = await supabase.functions.invoke("subscription-billing", { body: { action: "get" } });
    setSub((data as any)?.subscription ?? null);
    setHistory((data as any)?.history ?? []);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: planRows } = await supabase
        .from("pricing_plans").select("*").eq("is_active", true).order("sort_order");
      setPlans(((planRows as any[]) ?? []).map((p) => ({
        ...p,
        features: Array.isArray(p.features) ? (p.features as string[]) : [],
      })));

      const reference = params.get("reference") || params.get("trxref");
      if (reference) {
        const { data } = await supabase.functions.invoke("subscription-billing", {
          body: { action: "verify", reference },
        });
        const res = data as any;
        if (res?.status === "active") {
          toast({ title: "Plan activated", description: `Your ${res.plan ?? ""} plan is now active.` });
        } else if (res?.status) {
          toast({ title: "Payment not completed", description: `Payment status: ${res.status}. Your plan was not changed.`, variant: "destructive" });
        }
        params.delete("reference");
        params.delete("trxref");
        setParams(params, { replace: true });
      } else {
        await supabase.functions.invoke("subscription-billing", { body: { action: "reconcile" } });
      }

      await loadSubscription();
      setLoading(false);
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const choosePlan = async (plan: Plan) => {
    setBusyPlan(plan.id);
    const { data, error } = await supabase.functions.invoke("subscription-billing", {
      body: {
        action: "checkout",
        plan_id: plan.id,
        billing_period: annual ? "annual" : "monthly",
        callback_url: `${window.location.origin}/dashboard/subscription`,
      },
    });
    setBusyPlan(null);
    const res = data as any;
    if (error || res?.error) {
      toast({ title: "Could not start upgrade", description: res?.error ?? error?.message, variant: "destructive" });
      return;
    }
    if (res?.activated) {
      toast({ title: `${plan.name} plan activated` });
      loadSubscription();
      return;
    }
    if (res?.authorization_url) window.location.href = res.authorization_url;
  };

  const cancel = async () => {
    const { data } = await supabase.functions.invoke("subscription-billing", { body: { action: "cancel" } });
    if ((data as any)?.cancelled) {
      toast({ title: "Subscription cancelled", description: "You keep access until the end of the current period." });
      loadSubscription();
    }
  };

  const priceFor = (p: Plan) => {
    const monthly = Number(p.price) || 0;
    if (monthly <= 0) return 0;
    return annual ? Math.round(monthly * 12 * 0.8) : Math.round(monthly);
  };

  return (
    <DashboardLayout title="Subscription" description="Your plan and billing">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Crown className="w-4 h-4 text-primary" /> Current Plan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-16 rounded-lg bg-muted/40 animate-pulse" />
            ) : sub ? (
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <div>
                  <p className="font-heading text-2xl font-bold text-foreground">{sub.plan_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {Number(sub.amount) > 0 ? `${formatNaira(Number(sub.amount), 0)} / ${sub.billing_period === "annual" ? "year" : "month"}` : "Free"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Status</p>
                  <Badge variant="outline" className={statusStyles[sub.status] ?? ""}>{sub.status}</Badge>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">Started</p>
                  <p className="text-sm font-medium">{fmtDate(sub.started_at)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1">
                    {sub.status === "cancelled" ? "Access until" : "Renews"}
                  </p>
                  <p className="text-sm font-medium">{fmtDate(sub.current_period_end)}</p>
                </div>
                {sub.status === "active" && Number(sub.amount) > 0 && (
                  <Button variant="outline" size="sm" className="rounded-lg ml-auto" onClick={cancel}>
                    Cancel plan
                  </Button>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                You are on pay-as-you-go with automatic volume discounts. Pick a plan below to upgrade.
              </p>
            )}
            {sub?.last_error && (
              <p className="text-xs text-destructive mt-3">Last billing issue: {sub.last_error}</p>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center justify-center gap-3">
          <span className={`text-sm font-medium ${!annual ? "text-foreground" : "text-muted-foreground"}`}>Monthly</span>
          <button
            onClick={() => setAnnual(!annual)}
            role="switch"
            aria-checked={annual}
            aria-label="Toggle annual billing"
            className={`relative w-12 h-6 rounded-full transition-colors ${annual ? "bg-primary" : "bg-border"}`}
          >
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-card shadow-sm transition-transform ${annual ? "translate-x-6" : "translate-x-0.5"}`} />
          </button>
          <span className={`text-sm font-medium ${annual ? "text-foreground" : "text-muted-foreground"}`}>
            Annual <Badge variant="secondary" className="ml-1.5 text-[10px] font-bold text-primary">Save 20%</Badge>
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((plan) => {
            const isCustom = plan.period === "custom" && Number(plan.price) <= 0;
            const isCurrent = sub?.plan_id === plan.id && sub?.status === "active";
            const amount = priceFor(plan);
            return (
              <Card key={plan.id} className={`h-full flex flex-col ${plan.is_highlighted ? "border-primary/40 ring-1 ring-primary/20" : "border-border/60"}`}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-heading">{plan.name}</CardTitle>
                    {isCurrent && <Badge className="text-[10px]">Current</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{plan.description}</p>
                </CardHeader>
                <CardContent className="flex flex-col flex-1">
                  <div className="mb-4">
                    <span className="font-heading text-2xl font-bold text-foreground">
                      {isCustom ? "Custom" : amount === 0 ? "Free" : formatNaira(amount, 0)}
                    </span>
                    {!isCustom && amount > 0 && (
                      <span className="text-sm text-muted-foreground">{annual ? "/yr" : "/mo"}</span>
                    )}
                  </div>
                  <ul className="space-y-2 mb-5 flex-1">
                    {plan.features.slice(0, 6).map((f) => (
                      <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                  {isCustom ? (
                    <Button asChild variant="outline" className="w-full rounded-lg h-10">
                      <a href="/contact">Contact sales</a>
                    </Button>
                  ) : (
                    <Button
                      className="w-full rounded-lg h-10 font-semibold"
                      variant={plan.is_highlighted ? "default" : "outline"}
                      disabled={isCurrent || busyPlan === plan.id}
                      onClick={() => choosePlan(plan)}
                    >
                      {busyPlan === plan.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : isCurrent ? "Current plan" : amount === 0 ? "Switch to Starter" : `Upgrade to ${plan.name}`}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Billing history
            </CardTitle>
          </CardHeader>
          <CardContent>
            {history.length === 0 ? (
              <p className="text-xs text-muted-foreground">No subscription activity yet.</p>
            ) : (
              <div className="space-y-2">
                {history.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-xs border border-border/60 rounded-lg px-3 py-2">
                    <span className="font-medium">{h.plan_name}</span>
                    <span className="text-muted-foreground">{h.billing_period}</span>
                    <span className="font-semibold">{Number(h.amount) > 0 ? formatNaira(Number(h.amount), 0) : "Free"}</span>
                    <Badge variant="outline" className={statusStyles[h.status] ?? ""}>{h.status}</Badge>
                    <span className="text-muted-foreground">{fmtDate(h.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </DashboardLayout>
  );
}
