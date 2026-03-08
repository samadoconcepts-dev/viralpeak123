import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const results = [
  { platform: "YouTube Subscribers", before: "40K", after: "295K", growth: "+637%", orders: "1 Order/Month" },
  { platform: "Instagram Followers", before: "12K", after: "180K", growth: "+1,400%", orders: "3 Orders/Month" },
  { platform: "TikTok Likes", before: "150K", after: "900K", growth: "+500%", orders: "2 Orders/Month" },
];

const ResultsSection = () => {
  return (
    <section id="results" className="py-24 bg-surface-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.06),transparent_60%)]" />
      <div className="container mx-auto px-4 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">
            72M+ Successful Deliveries
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-surface-dark-foreground tracking-tight">
            Real Customer Results
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5">
          {results.map((r, i) => (
            <motion.div
              key={r.platform}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border/10 bg-surface-dark p-8 text-center hover:border-primary/30 transition-all duration-300 group"
            >
              <p className="text-xs font-semibold text-surface-dark-foreground/50 uppercase tracking-wider mb-5">{r.platform}</p>
              <div className="flex items-center justify-center gap-4 mb-3">
                <span className="font-heading text-xl text-surface-dark-foreground/40">{r.before}</span>
                <ArrowRight className="w-4 h-4 text-primary/60" />
                <span className="font-heading text-3xl font-bold text-primary">{r.after}</span>
              </div>
              <span className="inline-block text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-3">
                {r.growth}
              </span>
              <p className="text-xs text-surface-dark-foreground/35 font-medium">{r.orders}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ResultsSection;
