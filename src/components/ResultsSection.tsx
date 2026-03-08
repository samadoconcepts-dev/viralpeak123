import { motion } from "framer-motion";

const results = [
  { platform: "YouTube Subscribers", before: "40K", after: "295K", orders: "1 Orders/Month" },
  { platform: "Instagram Followers", before: "12K", after: "180K", orders: "3 Orders/Month" },
  { platform: "TikTok Likes", before: "150K", after: "900K", orders: "2 Orders/Month" },
];

const ResultsSection = () => {
  return (
    <section id="results" className="py-20 bg-surface-dark">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-sm font-medium text-primary uppercase tracking-wider">
            More Than 72M+ Successful Cases
          </span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold mt-2 text-surface-dark-foreground">
            Customer Results
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {results.map((r, i) => (
            <motion.div
              key={r.platform}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12 }}
              className="bg-surface-dark border border-border/20 rounded-xl p-8 text-center hover:border-primary/40 transition-colors"
            >
              <p className="text-sm text-surface-dark-foreground/60 mb-3">{r.platform}</p>
              <div className="flex items-center justify-center gap-3 mb-4">
                <span className="font-heading text-2xl text-surface-dark-foreground/50">{r.before}</span>
                <span className="text-primary font-bold text-xl">→</span>
                <span className="font-heading text-3xl font-bold text-primary">{r.after}</span>
              </div>
              <p className="text-xs text-surface-dark-foreground/40">@{r.orders}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ResultsSection;
