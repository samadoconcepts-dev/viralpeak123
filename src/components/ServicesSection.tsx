import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { Instagram, Youtube, Facebook, Twitter, ArrowRight, Apple } from "lucide-react";
import { Button } from "@/components/ui/button";
import SocialBoostSection from "@/components/SocialBoostSection";
import TelegramIcon from "@/components/TelegramIcon";
import TikTokIcon from "@/components/TikTokIcon";
import RedditIcon from "@/components/RedditIcon";
import SpotifyIcon from "@/components/SpotifyIcon";

const services = [
  { icon: Instagram, name: "Instagram", desc: "Followers, Likes, Views & Comments", items: ["Followers", "Likes", "Views", "Comments"], bg: "bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]" },
  { icon: Youtube, name: "YouTube", desc: "Subscribers, Views, Likes & Watch Hours", items: ["Subscribers", "Views", "Likes", "Watch Hours"], bg: "bg-[#FF0000]" },
  { icon: TikTokIcon, name: "TikTok", desc: "Followers, Views, Likes & Shares", items: ["Followers", "Views", "Likes", "Shares"], bg: "bg-[#010101]" },
  { icon: Facebook, name: "Facebook", desc: "Page Likes, Followers & Post Engagement", items: ["Page Likes", "Followers", "Post Likes", "Views"], bg: "bg-[#1877F2]" },
  { icon: Twitter, name: "Twitter / X", desc: "Followers, Likes, Retweets & Views", items: ["Followers", "Likes", "Retweets", "Views"], bg: "bg-[#1DA1F2]" },
  { icon: TelegramIcon, name: "Telegram", desc: "Members, Views, Reactions & Comments", items: ["Members", "Views", "Reactions", "Comments"], bg: "bg-[#2AABEE]" },
  { icon: SpotifyIcon, name: "Spotify", desc: "Plays, Followers, Saves & Listeners", items: ["Plays", "Followers", "Saves", "Listeners"], bg: "bg-[#1DB954]" },
  { icon: RedditIcon, name: "Reddit", desc: "Upvotes, Members & Comments", items: ["Upvotes", "Members", "Comments"], bg: "bg-[#FF4500]" },
];

const ServicesSection = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleClick = (platformName: string) => {
    const platform = platformName.replace(" / X", "").toLowerCase();
    if (user) {
      navigate(`/dashboard/orders?platform=${encodeURIComponent(platform)}`);
    } else {
      navigate(`/auth?redirect=${encodeURIComponent(`/dashboard/orders?platform=${encodeURIComponent(platform)}`)}`);
    }
  };

  return (
    <section id="services" className="py-20 bg-muted/50 dark:bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-14"
        >
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-3">Our Services</span>
          <h2 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight">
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
              className="rounded-xl border border-border bg-card p-5 hover:border-primary/25 hover:-translate-y-1 hover:shadow-elevated transition-all duration-300 group cursor-pointer"
              onClick={() => handleClick(s.name)}
            >
              <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform`}>
                <s.icon className="w-5 h-5 text-white" />
              </div>
              <h3 className="font-heading font-semibold text-base text-foreground mb-1 group-hover:text-primary transition-colors">{s.name}</h3>
              <p className="text-sm text-muted-foreground mb-3">{s.desc}</p>
              <div className="flex flex-wrap gap-1.5">
                {s.items.map((item) => (
                  <span key={item} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border">
                    {item}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                Order now <ArrowRight className="w-3 h-3" />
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
      <SocialBoostSection className="pb-0" />
    </section>
  );
};

export default ServicesSection;
