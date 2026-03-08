import { motion } from "framer-motion";
import { Instagram, Youtube, Music2, Facebook, Twitter, MessageCircle } from "lucide-react";

const services = [
  { icon: Instagram, name: "Instagram", items: ["Followers", "Likes", "Views", "Comments"], color: "from-pink-500 to-rose-400" },
  { icon: Youtube, name: "YouTube", items: ["Subscribers", "Views", "Likes", "Watch Hours"], color: "from-red-500 to-red-600" },
  { icon: Music2, name: "TikTok", items: ["Followers", "Views", "Likes", "Shares"], color: "from-slate-700 to-slate-900" },
  { icon: Facebook, name: "Facebook", items: ["Page Likes", "Followers", "Post Likes", "Views"], color: "from-blue-500 to-blue-600" },
  { icon: Twitter, name: "Twitter / X", items: ["Followers", "Likes", "Retweets", "Views"], color: "from-slate-800 to-slate-900" },
  { icon: MessageCircle, name: "Telegram", items: ["Members", "Views", "Reactions", "Comments"], color: "from-sky-400 to-sky-500" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-24 gradient-subtle">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-3">Our Services</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight">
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
              className="bg-card rounded-xl border border-border/80 p-6 hover:shadow-elevated transition-all duration-300 group"
            >
              <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${s.color} flex items-center justify-center mb-4 shadow-sm`}>
                <s.icon className="w-5 h-5 text-primary-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-base text-card-foreground mb-3">{s.name}</h3>
              <div className="flex flex-wrap gap-1.5">
                {s.items.map((item) => (
                  <span key={item} className="text-xs px-2.5 py-1 rounded-md bg-muted text-muted-foreground font-medium">
                    {item}
                  </span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
