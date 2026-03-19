import { motion } from "framer-motion";
import { Shield, Zap, Headphones, TrendingUp, Users, Lock } from "lucide-react";

const features = [
  { icon: Shield, title: "Account Safe", description: "Real tools with sane velocity. Designed to be account-friendly so you never risk a ban." },
  { icon: Zap, title: "Instant Delivery", description: "Kickstart momentum in minutes. Orders begin processing the moment you submit." },
  { icon: Headphones, title: "Expert Support", description: "Trained specialists available around the clock. Real people, real solutions." },
  { icon: TrendingUp, title: "Growth Toolkit", description: "Free profile link generators, smart comment tools, and analytics insights." },
  { icon: Users, title: "Reseller Ready", description: "Bulk pricing, full API access, and white-label child panels for scale." },
  { icon: Lock, title: "Enterprise Security", description: "All data and transactions protected with industry-standard encryption." },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 bg-[hsl(var(--surface-dark))]">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block text-[10px] font-semibold text-primary uppercase tracking-[0.2em] mb-3">Why Choose Us</span>
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-[hsl(var(--surface-dark-foreground))] tracking-tight">
            Everything You Need to <span className="text-gradient-primary">Grow</span>
          </h2>
          <p className="text-[hsl(var(--sidebar-foreground))] mt-3 max-w-md mx-auto text-sm leading-relaxed">
            Powerful features built for creators, brands, agencies and resellers who demand results.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="group p-5 rounded-xl border border-border/20 bg-[hsl(var(--sidebar-accent))] hover:border-primary/25 transition-all duration-300"
            >
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3 group-hover:bg-primary/15 transition-colors">
                <f.icon className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-sm text-[hsl(var(--surface-dark-foreground))] mb-1">{f.title}</h3>
              <p className="text-xs text-[hsl(var(--sidebar-foreground))] leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
