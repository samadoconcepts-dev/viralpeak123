import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

const results = [
  { platform: "YouTube Subscribers", before: "40K", after: "295K", growth: "+637%", orders: "1 Order/Month" },
  { platform: "Instagram Followers", before: "12K", after: "180K", growth: "+1,400%", orders: "3 Orders/Month" },
  { platform: "TikTok Likes", before: "150K", after: "900K", growth: "+500%", orders: "2 Orders/Month" },
];

const ResultsSection = () => {
  return (
    <section id="results" className="py-20 bg-[hsl(var(--surface-dark))] relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,hsl(var(--primary)/0.05),transparent_60%)]" />
      <div className="container mx-auto px-4 relative">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block text-[10px] font-semibold text-primary uppercase tracking-[0.2em] mb-3">
            72M+ Successful Deliveries
          </span>
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-[hsl(var(--surface-dark-foreground))] tracking-tight">
            Real Customer Results
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-4">
          {results.map((r, i) => (
            <motion.div
              key={r.platform}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="rounded-xl border border-border/15 bg-[hsl(var(--sidebar-accent))] p-7 text-center hover:border-primary/25 transition-all duration-300"
            >
              <p className="text-[10px] font-semibold text-[hsl(var(--sidebar-foreground))] uppercase tracking-wider mb-4">{r.platform}</p>
              <div className="flex items-center justify-center gap-3 mb-3">
                <span className="font-heading text-lg text-[hsl(var(--sidebar-foreground))]">{r.before}</span>
                <ArrowRight className="w-3.5 h-3.5 text-primary/60" />
                <span className="font-heading text-2xl font-bold text-primary">{r.after}</span>
              </div>
              <span className="inline-block text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full mb-2">
                {r.growth}
              </span>
              <p className="text-[10px] text-[hsl(var(--sidebar-foreground))] font-medium">{r.orders}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ResultsSection;
