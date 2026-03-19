import { motion } from "framer-motion";
import { Shield, Zap, Award, TrendingUp, ArrowRight, BarChart3, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

const stats = [
  { icon: BarChart3, value: "72M+", label: "Orders Processed" },
  { icon: Users, value: "140K+", label: "Active Users" },
  { icon: TrendingUp, value: "99.8%", label: "Uptime SLA" },
];

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="relative pt-14 min-h-[85vh] flex items-center overflow-hidden bg-[hsl(var(--surface-dark))]">
      {/* Background effects */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,hsl(var(--primary)/0.08)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,hsl(var(--primary)/0.04)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(hsl(var(--primary)/0.03)_1px,transparent_1px)] bg-[length:32px_32px]" />
      </div>

      <div className="container mx-auto px-4 py-16">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-medium mb-6"
            >
              <Zap className="w-3 h-3" />
              AI-Powered Social Growth Platform
            </motion.div>

            {/* Heading */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-bold leading-[1.1] mb-5 text-foreground">
              Institutional-Grade{" "}
              <span className="text-gradient-primary drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] dark:drop-shadow-none">Social Growth</span>
              {" "}Infrastructure
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground mb-8 max-w-xl mx-auto leading-relaxed">
              AI-driven engagement engine trusted by 140K+ creators and agencies. Real-time analytics, smart delivery, and enterprise-grade reliability.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
              <Button
                size="lg"
                className="h-11 px-6 text-sm font-semibold rounded-lg gradient-primary text-primary-foreground border-0 gap-2"
                onClick={() => navigate("/auth")}
              >
                Start Growing <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 px-6 text-sm font-semibold rounded-lg border-border/40 text-[hsl(var(--surface-dark-foreground))] hover:bg-[hsl(var(--sidebar-accent))]"
                onClick={() => navigate("/pricing")}
              >
                View Pricing
              </Button>
            </div>

            {/* Trust badges */}
            <div className="flex flex-wrap gap-5 justify-center mb-12">
              {[
                { icon: Shield, text: "Bank-Grade Security" },
                { icon: Award, text: "Since 2020" },
                { icon: Zap, text: "0.12s Avg. Delivery" },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-1.5 text-xs text-[hsl(var(--sidebar-foreground))]">
                  <item.icon className="w-3.5 h-3.5 text-primary" />
                  <span className="font-medium">{item.text}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Stats bar */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="grid grid-cols-3 gap-4 max-w-lg mx-auto"
          >
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 + i * 0.1 }}
                className="text-center p-4 rounded-xl border border-border/30 bg-[hsl(var(--sidebar-accent))/0.5] backdrop-blur-sm"
              >
                <stat.icon className="w-4 h-4 text-primary mx-auto mb-2" />
                <p className="font-heading text-lg sm:text-xl font-bold text-primary">{stat.value}</p>
                <p className="text-[10px] text-[hsl(var(--sidebar-foreground))] font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
