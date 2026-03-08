import { motion } from "framer-motion";
import { Shield, Zap, Headphones, TrendingUp, Users, Lock } from "lucide-react";

const features = [
  {
    icon: Shield,
    title: "Account Safe",
    description: "Real tools, sane velocity, account-friendly. No bots that risk your account.",
  },
  {
    icon: Zap,
    title: "Instant Delivery",
    description: "Kickstart momentum in minutes, not days. Orders start processing right away.",
  },
  {
    icon: Headphones,
    title: "24/7 Support",
    description: "Around the clock trained help that delivers. Real humans, real solutions.",
  },
  {
    icon: TrendingUp,
    title: "Growth Toolkit",
    description: "Free tools to generate profile links, smart comments, and analytics insights.",
  },
  {
    icon: Users,
    title: "Reseller Ready",
    description: "Bulk pricing, API access, and child panels for resellers operating at scale.",
  },
  {
    icon: Lock,
    title: "SSL Secured",
    description: "Your data and transactions are protected with enterprise-grade encryption.",
  },
];

const FeaturesSection = () => {
  return (
    <section id="features" className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-sm font-medium text-primary uppercase tracking-wider">Why Choose Us</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold mt-2 text-foreground">
            Everything You Need to <span className="text-gradient-primary">Grow</span>
          </h2>
          <p className="text-muted-foreground mt-3 max-w-md mx-auto">
            Powerful features built for creators, brands, agencies and resellers.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="group p-6 rounded-xl border border-border bg-card hover:shadow-lg hover:border-primary/30 transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-lg bg-accent flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                <f.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-lg text-card-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
