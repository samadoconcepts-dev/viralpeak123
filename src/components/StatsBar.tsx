import { motion } from "framer-motion";
import { BarChart3, Headphones, Tag, Zap } from "lucide-react";

const stats = [
  { icon: Zap, value: "0.12s", label: "Avg. Processing" },
  { icon: BarChart3, value: "72M+", label: "Orders Delivered" },
  { icon: Tag, value: "₦5/K", label: "Starting Price" },
  { icon: Headphones, value: "<24h", label: "Support Response" },
];

const StatsBar = () => {
  return (
    <section className="py-8 bg-muted/50 dark:bg-background border-y border-border">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4"
        >
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="text-center p-4 rounded-xl border border-border bg-card/50 backdrop-blur-sm"
            >
              <stat.icon aria-hidden="true" className="w-4 h-4 text-primary mx-auto mb-2" />
              <p className="font-heading text-xl sm:text-2xl font-bold text-primary">{stat.value}</p>
              <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default StatsBar;
