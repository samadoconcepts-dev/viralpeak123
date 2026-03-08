import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const categories = [
  {
    title: "Getting Started",
    faqs: [
      { q: "How do I create an account?", a: "Click 'Join Now' on the homepage or visit the sign-up page. Enter your email and password, and you're ready to go. No credit card required." },
      { q: "How do I place my first order?", a: "After signing in, go to the Dashboard and use the Quick Order form. Select a platform, service, paste your link, set the quantity, and click Place Order." },
      { q: "Is there a minimum deposit?", a: "Yes, the minimum deposit is $1.00. You can add funds via credit card, PayPal, or cryptocurrency." },
    ],
  },
  {
    title: "Orders & Delivery",
    faqs: [
      { q: "How long does delivery take?", a: "Delivery times vary by service. Most orders start within minutes. Check the estimated delivery time listed on each service for details." },
      { q: "What if my order isn't delivered?", a: "If an order isn't completed within the estimated timeframe, contact our support team. We offer full refunds or refills for undelivered orders." },
      { q: "Can I cancel an order?", a: "Orders can be cancelled if they haven't started processing yet. Once processing begins, cancellation isn't possible but refills are available if there's a drop." },
      { q: "What does 'partial' status mean?", a: "Partial means the order was only partially completed. You'll be refunded for the undelivered portion automatically." },
    ],
  },
  {
    title: "Payments & Billing",
    faqs: [
      { q: "What payment methods do you accept?", a: "We accept Visa, Mastercard, PayPal, Bitcoin (BTC), Ethereum (ETH), USDT, and bank transfers for Enterprise accounts." },
      { q: "Are there any hidden fees?", a: "No hidden fees. The price shown at checkout is exactly what you pay. Volume discounts are applied automatically." },
      { q: "How do refunds work?", a: "Refunds are credited to your BuzzPanel wallet balance. Processing takes 0-24 hours depending on the service." },
    ],
  },
  {
    title: "Account & Security",
    faqs: [
      { q: "Is my account information safe?", a: "Yes. We use SSL encryption, never store passwords in plain text, and don't share your data with third parties." },
      { q: "Will using BuzzPanel get my social media account banned?", a: "Our services are designed with account safety in mind. We use gradual delivery and real engagement sources to minimize any risk." },
      { q: "How do I reset my password?", a: "Click 'Forgot Password' on the sign-in form. You'll receive a reset link via email within minutes." },
    ],
  },
  {
    title: "API & Resellers",
    faqs: [
      { q: "How do I get API access?", a: "API access is available on all plans. Generate your API key in Dashboard > Settings > API. See our API Documentation for integration details." },
      { q: "What is a child panel?", a: "A child panel is a white-labeled version of BuzzPanel that you can brand and resell as your own. Available on Agency and Enterprise plans." },
      { q: "Do bulk discounts apply to API orders?", a: "Yes! Volume discounts apply equally to orders placed via the API and the web dashboard." },
    ],
  },
];

const HelpFaq = () => (
  <div className="min-h-screen bg-background">
    <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
      <div className="container mx-auto px-4 flex items-center justify-between h-14">
        <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium">
          <ArrowLeft className="w-4 h-4" /> Home
        </a>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-heading font-bold text-sm text-foreground tracking-tight">Help & FAQ</span>
        </div>
        <Button size="sm" className="rounded-lg shadow-professional" asChild>
          <a href="/dashboard">Dashboard</a>
        </Button>
      </div>
    </header>

    <main className="container mx-auto px-4 py-12 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-3">
          Help & <span className="text-gradient-primary">FAQ</span>
        </h1>
        <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
          Find answers to the most common questions. Can't find what you need? <a href="/contact" className="text-primary hover:underline font-medium">Contact us</a>.
        </p>
      </motion.div>

      <div className="space-y-8">
        {categories.map((cat, ci) => (
          <motion.div
            key={cat.title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + ci * 0.05 }}
          >
            <h2 className="font-heading font-semibold text-base text-foreground mb-3">{cat.title}</h2>
            <Accordion type="single" collapsible className="space-y-2">
              {cat.faqs.map((faq, fi) => (
                <AccordionItem
                  key={fi}
                  value={`${ci}-${fi}`}
                  className="border border-border/60 rounded-lg px-4 data-[state=open]:border-primary/20 transition-colors"
                >
                  <AccordionTrigger className="text-sm font-semibold text-foreground hover:no-underline py-3.5">
                    {faq.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm text-muted-foreground leading-relaxed pb-4">
                    {faq.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </motion.div>
        ))}
      </div>

      {/* Bottom CTA */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-14 rounded-xl border border-border/60 bg-card shadow-professional p-8 text-center"
      >
        <h3 className="font-heading font-semibold text-lg text-foreground mb-2">Still need help?</h3>
        <p className="text-sm text-muted-foreground mb-5">Our support team is available 24/7 to assist you.</p>
        <div className="flex gap-3 justify-center">
          <Button variant="outline" className="rounded-lg font-semibold" asChild>
            <a href="/contact">Contact Us</a>
          </Button>
          <Button className="rounded-lg font-semibold" asChild>
            <a href="/dashboard">Go to Dashboard</a>
          </Button>
        </div>
      </motion.div>
    </main>
    <Footer />
  </div>
);

export default HelpFaq;
