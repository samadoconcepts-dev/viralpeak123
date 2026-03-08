import { motion } from "framer-motion";

const stats = [
  { value: "0.12s", label: "Order Every" },
  { value: "72M+", label: "Orders Completed" },
  { value: "$0.01/K", label: "Starting Price" },
  { value: "24/7", label: "Live Support" },
];

const StatsBar = () => {
  return (
    <section className="py-12 bg-surface-dark">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="text-center"
            >
              <p className="font-heading text-3xl md:text-4xl font-bold text-primary">{stat.value}</p>
              <p className="text-sm text-surface-dark-foreground/70 mt-1">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsBar;
