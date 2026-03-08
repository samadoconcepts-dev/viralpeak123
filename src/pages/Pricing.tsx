import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Footer from "@/components/Footer";
import {
  Zap,
  ArrowLeft,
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

const plans = [
  {
    name: "Starter",
    icon: Rocket,
    description: "Perfect for creators just getting started with social growth.",
    price: 0,
    priceLabel: "Free",
    period: "",
    highlight: false,
    features: [
      "Access to all platforms",
      "Standard delivery speed",
      "Email support",
      "Basic analytics",
      "Pay-as-you-go pricing",
      "No minimum deposit",
    ],
    cta: "Get Started Free",
  },
  {
    name: "Pro",
    icon: Star,
    description: "For serious creators and small agencies scaling their growth.",
    price: 29,
    priceLabel: "$29",
    period: "/mo",
    highlight: true,
    badge: "Most Popular",
    features: [
      "Everything in Starter",
      "10% discount on all services",
      "Priority delivery speed",
      "Priority support (live chat)",
      "Advanced analytics dashboard",
      "Bulk order tools",
      "Custom order scheduling",
    ],
    cta: "Start Pro Trial",
  },
  {
    name: "Agency",
    icon: Users,
    description: "Built for agencies managing multiple client accounts at scale.",
    price: 99,
    priceLabel: "$99",
    period: "/mo",
    highlight: false,
    features: [
      "Everything in Pro",
      "20% discount on all services",
      "Fastest delivery priority",
      "Dedicated account manager",
      "White-label child panels",
      "Team member access (5 seats)",
      "Custom API rate limits",
      "Invoice billing",
    ],
    cta: "Contact Sales",
  },
  {
    name: "Enterprise",
    icon: Building2,
    description: "Custom solutions for large-scale resellers and enterprises.",
    price: null,
    priceLabel: "Custom",
    period: "",
    highlight: false,
    features: [
      "Everything in Agency",
      "Up to 40% bulk discounts",
      "Unlimited team seats",
      "Custom API integrations",
      "SLA guarantees",
      "24/7 priority phone support",
      "Custom service packages",
      "Volume-based pricing tiers",
    ],
    cta: "Talk to Us",
  },
];

const bulkTiers = [
  { volume: "$0 - $99", discount: "0%", label: "Standard" },
  { volume: "$100 - $499", discount: "5%", label: "Bronze" },
  { volume: "$500 - $1,999", discount: "10%", label: "Silver" },
  { volume: "$2,000 - $4,999", discount: "15%", label: "Gold" },
  { volume: "$5,000 - $9,999", discount: "25%", label: "Platinum" },
  { volume: "$10,000+", discount: "40%", label: "Diamond" },
];

const faqs = [
  {
    q: "How do bulk discounts work?",
    a: "Bulk discounts are automatically applied based on your monthly spending. The more you spend, the higher your discount tier. Discounts reset on the 1st of each month.",
  },
  {
    q: "Can I switch plans at any time?",
    a: "Yes, you can upgrade or downgrade your plan at any time. Upgrades take effect immediately, and downgrades apply at the start of your next billing cycle.",
  },
  {
    q: "Do plan discounts stack with bulk discounts?",
    a: "Yes! Your plan discount and bulk volume discount stack together. For example, an Agency plan (20%) combined with Gold tier (15%) gives you 35% total savings.",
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
    a: "A child panel is a white-labeled version of BuzzPanel that you can resell under your own brand. Available on Agency and Enterprise plans.",
  },
];

const Pricing = () => {
  const [annual, setAnnual] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" />
            Home
          </a>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">Pricing</span>
          </div>
          <Button size="sm" className="rounded-lg shadow-professional" asChild>
            <a href="/dashboard">Dashboard</a>
          </Button>
        </div>
      </header>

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
          {plans.map((plan, i) => {
            const displayPrice = plan.price !== null && annual ? Math.round(plan.price * 0.8) : plan.price;
            return (
              <motion.div
                key={plan.name}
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
                <Card className={`h-full flex flex-col shadow-professional ${plan.highlight ? "border-primary/40 ring-1 ring-primary/20" : "border-border/60"}`}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${plan.highlight ? "gradient-primary" : "bg-accent"}`}>
                        <plan.icon className={`w-4 h-4 ${plan.highlight ? "text-primary-foreground" : "text-primary"}`} />
                      </div>
                      <CardTitle className="text-base font-heading">{plan.name}</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{plan.description}</p>
                  </CardHeader>
                  <CardContent className="flex flex-col flex-1">
                    <div className="mb-5">
                      <span className="font-heading text-3xl font-bold text-foreground">
                        {displayPrice !== null ? `$${displayPrice}` : plan.priceLabel}
                      </span>
                      {plan.period && (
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
                      className={`w-full rounded-lg font-semibold h-10 ${plan.highlight ? "shadow-professional" : ""}`}
                      variant={plan.highlight ? "default" : "outline"}
                    >
                      {plan.cta}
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
              Discounts are applied automatically based on your monthly spending. Stack with plan discounts for maximum savings.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {bulkTiers.map((tier, i) => (
              <motion.div
                key={tier.label}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
              >
                <Card className="text-center shadow-professional border-border/60 hover:border-primary/20 transition-all">
                  <CardContent className="p-4">
                    <Badge variant="secondary" className="text-[10px] font-bold mb-2">{tier.label}</Badge>
                    <p className="font-heading text-2xl font-bold text-primary mb-1">{tier.discount}</p>
                    <p className="text-[10px] text-muted-foreground font-medium">{tier.volume}</p>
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
                  <p className="text-sm font-semibold text-foreground mb-0.5">Example: Agency + Gold Tier</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Agency plan (20% off) + $3,000/month spend (Gold = 15% off) = <span className="font-bold text-primary">35% total savings</span>. 
                    A $100 service costs just $65 instead.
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
            <Button size="lg" variant="secondary" className="gap-2 font-semibold rounded-lg shadow-elevated">
              Get Started Free <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default Pricing;
