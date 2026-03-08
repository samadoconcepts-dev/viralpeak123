import { motion } from "framer-motion";
import { Instagram, Youtube, Music2, Facebook, Twitter, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const services = [
  { icon: Instagram, name: "Instagram", items: ["Followers", "Likes", "Views", "Comments"], bg: "bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]" },
  { icon: Youtube, name: "YouTube", items: ["Subscribers", "Views", "Likes", "Watch Hours"], bg: "bg-[#FF0000]" },
  { icon: Music2, name: "TikTok", items: ["Followers", "Views", "Likes", "Shares"], bg: "bg-[#010101] dark:bg-white/10" },
  { icon: Facebook, name: "Facebook", items: ["Page Likes", "Followers", "Post Likes", "Views"], bg: "bg-[#1877F2]" },
  { icon: Twitter, name: "Twitter / X", items: ["Followers", "Likes", "Retweets", "Views"], bg: "bg-[#1DA1F2]" },
  { icon: MessageCircle, name: "Telegram", items: ["Members", "Views", "Reactions", "Comments"], bg: "bg-[#2AABEE]" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-24 bg-muted/50 dark:bg-surface-dark">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">Our Services</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground dark:text-surface-dark-foreground tracking-tight">
            All Major <span className="text-gradient-primary">Platforms</span> Covered
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {services.map((s, i) => (
            <motion.div
              key={s.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="bg-card rounded-xl border border-border p-6 hover:border-primary/30 hover:shadow-elevated transition-all duration-300 group dark:bg-surface-dark dark:border-border/10"
            >
              <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-4 shadow-sm`}>
                <s.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-heading font-semibold text-base text-foreground dark:text-surface-dark-foreground mb-3">{s.name}</h3>
              <div className="flex flex-wrap gap-1.5">
                {s.items.map((item) => (
                  <span key={item} className="text-xs px-2.5 py-1 rounded-md bg-muted text-muted-foreground dark:bg-white/5 dark:text-surface-dark-foreground/60 font-medium border border-border/50 dark:border-transparent">
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Button size="lg" className="gap-2 rounded-lg font-semibold shadow-professional" asChild>
            <a href="/services">Browse All Services <ArrowRight className="w-4 h-4" /></a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
