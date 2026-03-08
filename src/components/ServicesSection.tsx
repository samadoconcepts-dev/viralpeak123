import { motion } from "framer-motion";
import { Instagram, Youtube, Music2, Facebook, Twitter, MessageCircle } from "lucide-react";

const services = [
  { icon: Instagram, name: "Instagram", items: ["Followers", "Likes", "Views", "Comments"], color: "from-pink-500 to-orange-400" },
  { icon: Youtube, name: "YouTube", items: ["Subscribers", "Views", "Likes", "Watch Hours"], color: "from-red-500 to-red-600" },
  { icon: Music2, name: "TikTok", items: ["Followers", "Views", "Likes", "Shares"], color: "from-gray-900 to-gray-700" },
  { icon: Facebook, name: "Facebook", items: ["Page Likes", "Followers", "Post Likes", "Views"], color: "from-blue-600 to-blue-700" },
  { icon: Twitter, name: "Twitter / X", items: ["Followers", "Likes", "Retweets", "Views"], color: "from-gray-800 to-gray-900" },
  { icon: MessageCircle, name: "Telegram", items: ["Members", "Views", "Reactions", "Comments"], color: "from-sky-400 to-sky-600" },
];

const ServicesSection = () => {
  return (
    <section id="services" className="py-20 bg-secondary/50">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="text-sm font-medium text-primary uppercase tracking-wider">Our Services</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold mt-2 text-foreground">
            All Major <span className="text-gradient-primary">Platforms</span> Covered
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((s, i) => (
            <motion.div
              key={s.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="bg-card rounded-xl border border-border p-6 hover:shadow-lg transition-shadow"
            >
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${s.color} flex items-center justify-center mb-4`}>
                <s.icon className="w-6 h-6 text-primary-foreground" />
              </div>
              <h3 className="font-heading font-semibold text-lg text-card-foreground mb-3">{s.name}</h3>
              <div className="flex flex-wrap gap-2">
                {s.items.map((item) => (
                  <span key={item} className="text-xs px-3 py-1 rounded-full bg-secondary text-secondary-foreground">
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
