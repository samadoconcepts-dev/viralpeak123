import { motion } from "framer-motion";
import { Shield, Zap, Award, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import heroImg from "@/assets/hero-creator.jpg";

const HeroSection = () => {
  return (
    <section className="relative pt-24 pb-16 overflow-hidden">
      {/* Geometric background */}
      <div className="absolute top-0 right-0 w-1/2 h-full bg-accent/50 rounded-bl-[80px] -z-10" />
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/5 rounded-full blur-3xl -z-10" />

      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left column */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-6">
              <Rocket className="w-4 h-4" />
              Supercharge Your Socials
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold leading-tight mb-4">
              Elevate Your{" "}
              <span className="text-gradient-primary">Digital Presence</span>
              <br />
              With Confidence
            </h1>

            <p className="text-lg text-muted-foreground mb-4 max-w-lg">
              We empower creators, brands, and resellers to amplify engagement instantly with tools built for sustainable growth and account safety.
            </p>

            <div className="flex flex-col gap-3 mb-8">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Zap className="w-4 h-4 text-primary" />
                <span>72 Million+ Orders Delivered</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="w-4 h-4 text-primary" />
                <span>Safe & Automated Services</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Award className="w-4 h-4 text-primary" />
                <span>Trusted Since 2020</span>
              </div>
            </div>

            {/* Login form */}
            <div className="bg-card rounded-xl border border-border p-6 max-w-md shadow-lg">
              <h3 className="font-heading font-semibold text-lg mb-4 text-card-foreground">Sign In to Your Account</h3>
              <div className="flex flex-col gap-3">
                <Input placeholder="Username or Email" />
                <Input type="password" placeholder="Password" />
                <div className="flex gap-3">
                  <Button variant="outline" className="flex-1">Sign In</Button>
                  <Button className="flex-1">Join Now</Button>
                </div>
                <p className="text-xs text-muted-foreground text-center">
                  Don't have an account?{" "}
                  <a href="#" className="text-primary hover:underline font-medium">Sign up free</a>
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right column */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="relative hidden lg:block"
          >
            <div className="relative">
              <div className="absolute -inset-4 gradient-primary rounded-3xl opacity-20 blur-2xl" />
              <img
                src={heroImg}
                alt="Social media creator checking engagement on phone"
                className="relative rounded-3xl shadow-2xl w-full object-cover max-h-[600px]"
              />
            </div>
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -left-6 top-1/4 bg-card rounded-xl border border-border p-4 shadow-xl"
            >
              <p className="font-heading text-2xl font-bold text-primary">0.12s</p>
              <p className="text-xs text-muted-foreground">Avg. Delivery</p>
            </motion.div>
            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 3.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -right-2 bottom-1/4 bg-card rounded-xl border border-border p-4 shadow-xl"
            >
              <p className="font-heading text-2xl font-bold text-primary">72M+</p>
              <p className="text-xs text-muted-foreground">Orders Done</p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
