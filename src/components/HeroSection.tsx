import { motion } from "framer-motion";
import { Shield, Zap, Award, Rocket, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import heroImg from "@/assets/hero-creator.jpg";

const HeroSection = () => {
  return (
    <section className="relative pt-28 pb-20 overflow-hidden">
      {/* Subtle grid background */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(hsl(var(--primary)/0.06)_1px,transparent_1px)] bg-[length:24px_24px]" />
      <div className="absolute top-0 right-0 w-1/3 h-2/3 bg-accent/40 rounded-bl-[120px] -z-10 blur-sm" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-primary/3 rounded-full blur-3xl -z-10" />

      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/20 bg-accent text-accent-foreground text-sm font-medium mb-8"
            >
              <Rocket className="w-3.5 h-3.5" />
              Supercharge Your Socials
            </motion.div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-heading font-bold leading-[1.1] mb-6 tracking-tight">
              Elevate Your{" "}
              <span className="text-gradient-primary">Digital Presence</span>
              {" "}With Confidence
            </h1>

            <p className="text-base text-muted-foreground mb-8 max-w-lg leading-relaxed">
              Empowering creators, brands, and resellers to amplify engagement instantly with tools built for sustainable growth and complete account safety.
            </p>

            <div className="flex flex-wrap gap-6 mb-10">
              {[
                { icon: Zap, text: "72M+ Orders" },
                { icon: Shield, text: "Safe & Automated" },
                { icon: Award, text: "Since 2020" },
              ].map((item) => (
                <div key={item.text} className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                    <item.icon className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <span className="font-medium">{item.text}</span>
                </div>
              ))}
            </div>

            {/* Login card */}
            <div className="bg-card rounded-2xl border border-border p-6 max-w-sm shadow-elevated">
              <h3 className="font-heading font-semibold text-base mb-4 text-card-foreground">Sign in to your account</h3>
              <div className="flex flex-col gap-3">
                <Input placeholder="Email address" className="h-11" />
                <Input type="password" placeholder="Password" className="h-11" />
                <Button className="h-11 w-full gap-2 font-semibold rounded-lg">
                  Sign In <ArrowRight className="w-4 h-4" />
                </Button>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-px bg-border" />
                  <span className="text-xs text-muted-foreground">or</span>
                  <div className="flex-1 h-px bg-border" />
                </div>
                <Button variant="outline" className="h-11 w-full rounded-lg">
                  Create Free Account
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Right column */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative hidden lg:block"
          >
            <div className="relative">
              <div className="absolute -inset-1 gradient-primary rounded-2xl opacity-15 blur-xl" />
              <img
                src={heroImg}
                alt="Social media creator checking engagement on phone"
                className="relative rounded-2xl shadow-elevated w-full object-cover max-h-[560px]"
              />
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-surface-dark/40 via-transparent to-transparent rounded-2xl" />
            </div>

            {/* Floating cards */}
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-4 top-1/4 glass-card rounded-xl border border-border/60 p-4 shadow-elevated"
            >
              <p className="font-heading text-2xl font-bold text-primary">0.12s</p>
              <p className="text-xs text-muted-foreground font-medium">Avg. Delivery</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -right-2 bottom-1/3 glass-card rounded-xl border border-border/60 p-4 shadow-elevated"
            >
              <p className="font-heading text-2xl font-bold text-primary">72M+</p>
              <p className="text-xs text-muted-foreground font-medium">Orders Done</p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
