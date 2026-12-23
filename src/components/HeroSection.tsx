import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, TrendingUp, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { socialBoostFeatures } from "./SocialBoostSection";

const services = [
  { name: "Social Media Growth", icon: TrendingUp, bg: "bg-primary", url: "/services" },
  ...socialBoostFeatures,
];

const HeroSection = () => {
  const { user } = useAuth();

  return (
    <section className="relative isolate overflow-hidden bg-background pt-14">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.08),transparent_65%)]" />
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="container mx-auto px-4 py-10 text-center sm:py-16 lg:py-20"
      >
        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-sm font-medium text-primary">
          <Zap aria-hidden="true" className="h-3.5 w-3.5" />
          Five services, one wallet
        </div>
        <h1 className="font-heading text-[clamp(1.65rem,7.8vw,4rem)] font-bold leading-[1.1] tracking-tight text-foreground">
          Grow your audience.
          <span className="block text-gradient-primary">Stay connected.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          Boost your social media reach, get a virtual number or a one-time code,
          activate a travel eSIM, or create a temporary inbox. Pay in naira.
        </p>

        <nav aria-label="Explore services" className="mx-auto my-7 grid max-w-5xl grid-cols-2 gap-2.5 md:my-9 md:grid-cols-5 md:gap-3">
          {services.map(({ name, icon: Icon, bg, url }) => (
            <Link
              key={url}
              to={!user && url.startsWith("/dashboard/") ? `/auth?redirect=${encodeURIComponent(url)}` : url}
              className="group relative flex min-w-0 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card/80 px-2 py-4 text-sm font-semibold text-foreground transition-colors hover:border-primary/60 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary max-md:first:col-span-2 max-md:first:flex-row md:gap-3 md:py-6"
            >
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${bg} ${url === "/services" ? "text-primary-foreground" : "text-white"}`}>
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              {name}
              <ArrowUpRight aria-hidden="true" className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
            </Link>
          ))}
        </nav>

        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="gradient-primary h-11 gap-2 rounded-lg border-0 px-5 text-sm font-semibold text-primary-foreground">
            <Link to={user ? "/dashboard" : "/auth"}>
              {user ? "Dashboard" : "Get Started"} <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-11 rounded-lg px-5 text-sm font-semibold">
            <Link to="/pricing">View Pricing</Link>
          </Button>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroSection;
