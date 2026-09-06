import Seo from "@/components/Seo";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatNaira } from "@/lib/utils";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import {
  Check,
  Star,
  Users,
  Building2,
  Rocket,
  Crown,
  ArrowRight,
  HelpCircle,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface DbPlan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  is_highlighted: boolean;
  badge: string | null;
  features: string[];
  cta_text: string;
}

interface DbTier {
  id: string;
  label: string;
  min_spend: number;
  max_spend: number | null;
  discount_percent: number;
}

const planIcons = [Rocket, Star, Users, Building2];

const compactNaira = (n: number) => {
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `₦${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return `₦${n}`;
};

const tierRange = (t: DbTier) =>
  t.max_spend === null
    ? `${compactNaira(Number(t.min_spend))}+`
    : `${compactNaira(Number(t.min_spend))} - ${compactNaira(Number(t.max_spend) - 1)}`;


const faqs = [
  {
    q: "How do volume discounts work?",
    a: "Volume discounts are applied automatically at checkout based on how much you have spent in the last 30 days. The discount is calculated on our servers, so the price you see is the price you pay.",
  },
  {
    q: "Are subscription plans available now?",
    a: "Yes. Starter, Pro and Agency can be activated from your dashboard under Subscription. Paid plans are charged by card through Paystack and only become active once the payment is confirmed. Enterprise stays custom priced, so contact us for terms.",
  },
  {
    q: "How do plans and volume discounts work together?",
    a: "Volume discounts are applied to every order automatically based on your last 30 days of spend. A subscription plan sits on top of that and unlocks the plan features listed above.",
  },

  {
    q: "What payment methods do you accept?",
    a: "We accept all major credit cards, PayPal, cryptocurrency (BTC, ETH, USDT), and bank transfers for Enterprise accounts.",
  },
  {
    q: "Is there a free trial for paid plans?",
    a: "Pro plans come with a 7-day free trial. Agency and Enterprise plans offer a custom demo and onboarding experience.",
  },
  {
    q: "What is a child panel?",
    a: "A child panel is a white-labeled version of ViralPeak that you can resell under your own brand. Available on Agency and Enterprise plans.",
  },
];

const Pricing = () => {
  const [annual, setAnnual] = useState(false);
  const [plans, setPlans] = useState<DbPlan[]>([]);
  const [tiers, setTiers] = useState<DbTier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [planRes, tierRes] = await Promise.all([
        supabase.from("pricing_plans").select("*").eq("is_active", true).order("sort_order"),
        supabase.from("volume_discount_tiers").select("*").eq("is_active", true).order("sort_order"),
      ]);
      setPlans(
        ((planRes.data as any[]) ?? []).map((p) => ({
          ...p,
          features: Array.isArray(p.features) ? (p.features as string[]) : [],
        })),
      );
      setTiers((tierRes.data as any[] as DbTier[]) ?? []);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Pricing & Volume Discounts | ViralPeak"} description={"Transparent ViralPeak pricing with free entry, subscription tiers and automatic volume discounts of up to 40% as your order size grows."} path="/pricing" />
      <PageHeader title="Pricing" />

      <main className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-3">
            Simple, Transparent <span className="text-gradient-primary">Pricing</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
            Start free and scale as you grow. Volume discounts reward your loyalty automatically.
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3 mt-6">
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
              Annual
              <Badge variant="secondary" className="ml-1.5 text-[10px] font-bold text-primary">Save 20%</Badge>
            </span>
          </div>
        </motion.div>

        {/* Plan Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-20">
          {loading && plans.length === 0 &&
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-80 rounded-xl border border-border/60 bg-muted/30 animate-pulse" />
            ))}
          {plans.map((plan, i) => {
            const Icon = planIcons[i % planIcons.length];
            const isCustom = plan.period === "custom";
            const price = Number(plan.price) || 0;
            const displayPrice = annual && price > 0 ? Math.round(price * 0.8) : price;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="relative"
              >
                {plan.badge && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
                    <Badge className="bg-primary text-primary-foreground text-[10px] font-bold px-3 shadow-professional">
                      <Crown className="w-3 h-3 mr-1" />
                      {plan.badge}
                    </Badge>
                  </div>
                )}
                <Card className={`h-full flex flex-col shadow-professional ${plan.is_highlighted ? "border-primary/40 ring-1 ring-primary/20" : "border-border/60"}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${plan.is_highlighted ? "gradient-primary" : "bg-accent"}`}>
                        <Icon className={`w-4 h-4 ${plan.is_highlighted ? "text-primary-foreground" : "text-primary"}`} />
                      </div>
                      <CardTitle className="text-base font-heading">{plan.name}</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{plan.description}</p>
                  </CardHeader>
                  <CardContent className="flex flex-col flex-1">
                    <div className="mb-5">
                      <span className="font-heading text-3xl font-bold text-foreground">
                        {isCustom ? "Custom" : price === 0 ? "Free" : formatNaira(displayPrice, 0)}
                      </span>
                      {!isCustom && plan.period && (
                        <span className="text-sm text-muted-foreground">{plan.period}</span>
                      )}
                    </div>

                    <ul className="space-y-2.5 mb-6 flex-1">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-2 text-xs text-muted-foreground">
                          <Check className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
                          {f}
                        </li>
                      ))}
                    </ul>

                    <Button
                      asChild
                      className={`w-full rounded-lg font-semibold h-10 ${plan.is_highlighted ? "shadow-professional" : ""}`}
                      variant={plan.is_highlighted ? "default" : "outline"}
                    >
                      <Link to={isCustom ? "/contact" : "/dashboard/subscription"}>
                        {plan.cta_text}
                      </Link>
                    </Button>
                  </CardContent>
                </Card>

              </motion.div>
            );
          })}
        </div>

        {/* Bulk Discount Tiers */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-20"
        >
          <div className="text-center mb-10">
            <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">Volume Discounts</span>
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              Spend More, <span className="text-gradient-primary">Save More</span>
            </h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              Discounts are applied automatically at checkout based on your spending over the last 30 days.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {tiers.map((tier, i) => (
              <motion.div
                key={tier.id}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="text-center shadow-professional border-border/60 hover:border-primary/20 transition-all">
                  <CardContent className="p-4">
                    <Badge variant="secondary" className="text-[10px] font-bold mb-2">{tier.label}</Badge>
                    <p className="font-heading text-2xl font-bold text-primary mb-1">{Number(tier.discount_percent)}%</p>
                    <p className="text-[10px] text-muted-foreground font-medium">{tierRange(tier)}</p>
                  </CardContent>
                </Card>

              </motion.div>
            ))}
          </div>

          {/* Example calculation */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-8"
          >
            <Card className="bg-accent/50 dark:bg-accent/20 border-primary/10">
              <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-4">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                  <HelpCircle className="w-5 h-5 text-primary-foreground" />
                </div>
                <div className="text-center sm:text-left">
                  <p className="text-sm font-semibold text-foreground mb-0.5">Example: Gold Tier</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Spend ₦4M in the last 30 days and you reach Gold = <span className="font-bold text-primary">15% off every order</span>.
                    A ₦10,000 order costs just ₦8,500, applied automatically at checkout.
                  </p>

                </div>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* FAQ */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto mb-20"
        >
          <div className="text-center mb-10">
            <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">FAQ</span>
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              Common Questions
            </h2>
          </div>

          <Accordion type="single" collapsible className="space-y-2">
            {faqs.map((faq, i) => (
              <AccordionItem key={i} value={`faq-${i}`} className="border border-border/60 rounded-lg px-4 data-[state=open]:border-primary/20 transition-colors">
                <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline py-4">
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </motion.div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="rounded-2xl gradient-primary p-10 md:p-14 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_50%)]" />
          <div className="relative z-10 max-w-md mx-auto">
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-primary-foreground mb-3 tracking-tight">
              Ready to Start Saving?
            </h2>
            <p className="text-primary-foreground/75 text-sm mb-6 leading-relaxed">
              Create your free account and start growing today. Upgrade anytime as your needs scale.
            </p>
            <Button asChild size="lg" variant="secondary" className="gap-2 font-semibold rounded-lg shadow-elevated">
              <Link to="/auth">
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
