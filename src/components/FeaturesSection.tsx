import { motion } from "framer-motion";
import { Shield, Zap, Headphones, TrendingUp, Users, Lock } from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "Account Safe",
    description: "Real tools with sane velocity. Designed to be account-friendly so you never risk a ban.",
  },
  {
    icon: Zap,
    title: "Instant Delivery",
    description: "Kickstart momentum in minutes. Orders begin processing the moment you submit.",
  },
  {
    icon: Headphones,
    title: "Expert Support",
    description: "Trained specialists available around the clock. Real people, real solutions.",
  },
  {
    icon: TrendingUp,
    title: "Growth Toolkit",
    description: "Free profile link generators, smart comment tools, and analytics insights.",
  },
  {
    icon: Users,
    title: "Reseller Ready",
    description: "Bulk pricing, full API access, and white-label child panels for scale.",
  },
  {
    icon: Lock,
    title: "Enterprise Security",
    description: "All data and transactions protected with industry-standard encryption.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">Why Choose Us</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            Everything You Need to <span className="text-gradient-primary">Grow</span>
          </h2>
          <p className="text-muted-foreground mt-4 max-w-md mx-auto text-sm leading-relaxed">
            Powerful features built for creators, brands, agencies and resellers who demand results.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="group p-6 rounded-xl border border-border/80 bg-card hover:shadow-elevated hover:border-primary/20 transition-all duration-300"
            >
              <div className="w-10 h-10 rounded-lg bg-accent flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-base text-card-foreground mb-1.5">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
