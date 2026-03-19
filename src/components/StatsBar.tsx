import { motion } from "framer-motion";

const stats = [
  { value: "0.12s", label: "Avg. Processing" },
  { value: "72M+", label: "Orders Delivered" },
  { value: "$0.01/K", label: "Starting Price" },
  { value: "24/7", label: "Expert Support" },
];

const StatsBar = () => {
  return (
    <section className="py-8 bg-[hsl(225,30%,5%)] border-y border-border/10">
      <div className="container mx-auto px-4">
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
              <p className="font-heading text-xl md:text-2xl font-bold text-primary tracking-tight">{stat.value}</p>
              <p className="text-[10px] text-[hsl(var(--sidebar-foreground))] mt-1 font-medium">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsBar;
