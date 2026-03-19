import { motion } from "framer-motion";
import { Instagram, Youtube, Music2, Facebook, Twitter, MessageCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const services = [
  { icon: Instagram, name: "Instagram", items: ["Followers", "Likes", "Views", "Comments"], bg: "bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]" },
  { icon: Youtube, name: "YouTube", items: ["Subscribers", "Views", "Likes", "Watch Hours"], bg: "bg-[#FF0000]" },
  { icon: Music2, name: "TikTok", items: ["Followers", "Views", "Likes", "Shares"], bg: "bg-foreground" },
  { icon: Facebook, name: "Facebook", items: ["Page Likes", "Followers", "Post Likes", "Views"], bg: "bg-[#1877F2]" },
  { icon: Twitter, name: "Twitter / X", items: ["Followers", "Likes", "Retweets", "Views"], bg: "bg-[#1DA1F2]" },
  { icon: MessageCircle, name: "Telegram", items: ["Members", "Views", "Reactions", "Comments"], bg: "bg-[#2AABEE]" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-20 bg-muted/50 dark:bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block text-[10px] font-semibold text-primary uppercase tracking-[0.2em] mb-3">Our Services</span>
          <h2 className="font-heading text-2xl md:text-3xl font-bold text-foreground tracking-tight">
            All Major <span className="text-gradient-primary drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] dark:drop-shadow-none">Platforms</span> Covered
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {services.map((s, i) => (
            <motion.div
              key={s.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
              className="rounded-xl border border-border bg-card p-5 hover:border-primary/25 transition-all duration-300 group"
            >
              <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center mb-3 shadow-sm`}>
                <s.icon className="w-4 h-4 text-white" />
              </div>
              <h3 className="font-heading font-semibold text-sm text-foreground mb-2.5">{s.name}</h3>
              <div className="flex flex-wrap gap-1.5">
                {s.items.map((item) => (
                  <span key={item} className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border">
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center mt-10">
          <Button size="lg" className="gap-2 rounded-lg text-sm font-semibold gradient-primary text-primary-foreground border-0" asChild>
            <a href="/services">Browse All Services <ArrowRight className="w-4 h-4" /></a>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
