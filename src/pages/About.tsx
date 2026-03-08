import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Zap, Shield, Users, Globe, Heart } from "lucide-react";
import Footer from "@/components/Footer";

const values = [
  { icon: Shield, title: "Trust First", desc: "Every service is vetted for safety. We never risk your accounts." },
  { icon: Users, title: "Community Driven", desc: "Built by creators, for creators. Your feedback shapes our roadmap." },
  { icon: Globe, title: "Global Reach", desc: "Serving customers in 190+ countries with localized support." },
  { icon: Heart, title: "Quality Obsessed", desc: "We reject services that don't meet our strict quality standards." },
];

const About = () => (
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
          <span className="font-heading font-bold text-sm text-foreground tracking-tight">About Us</span>
        </div>
        <Button size="sm" className="rounded-lg shadow-professional" asChild>
          <a href="/dashboard">Dashboard</a>
        </Button>
      </div>
    </header>

    <main className="container mx-auto px-4 py-12 max-w-3xl">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
        <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-4">
          About <span className="text-gradient-primary">BuzzPanel</span>
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-xl">
          BuzzPanel was founded in 2020 with a simple mission: make social media growth accessible, safe, and affordable for everyone. From solo creators to enterprise resellers, we provide the tools and services needed to amplify digital presence with confidence.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-12">
        <h2 className="font-heading text-xl font-bold text-foreground mb-2">Our Story</h2>
        <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
          <p>
            What started as a small project to help independent creators compete with larger accounts has grown into one of the most trusted SMM platforms in the industry. With over 72 million orders delivered, we've helped thousands of users across 190+ countries achieve their social media goals.
          </p>
          <p>
            Our team of engineers, marketers, and support specialists works around the clock to ensure every order is processed safely and delivered on time. We continuously invest in new technologies and partnerships to bring you the best services at the lowest prices.
          </p>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <h2 className="font-heading text-xl font-bold text-foreground mb-6">Our Values</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {values.map((v, i) => (
            <motion.div
              key={v.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="p-5 rounded-xl border border-border/60 bg-card shadow-professional"
            >
              <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center mb-3">
                <v.icon className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-sm text-foreground mb-1">{v.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{v.desc}</p>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </main>
    <Footer />
  </div>
);

export default About;
