import { motion } from "framer-motion";

const stats = [
  { value: "0.12s", label: "Avg. Processing" },
  { value: "72M+", label: "Orders Delivered" },
  { value: "$0.01/K", label: "Starting Price" },
  { value: "24/7", label: "Expert Support" },
];

const StatsBar = () => {
  return (
    <section className="py-10 bg-muted/70 dark:bg-surface-dark relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,hsl(var(--primary)/0.04),transparent_70%)]" />
      <div className="container mx-auto px-4 relative">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="text-center"
            >
              <p className="font-heading text-2xl md:text-3xl font-bold text-primary tracking-tight">{stat.value}</p>
              <p className="text-xs md:text-sm text-muted-foreground dark:text-surface-dark-foreground/60 mt-1 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsBar;
