import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatNaira } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Search,
  Instagram,
  Youtube,
  Music2,
  Facebook,
  Twitter,
  MessageCircle,
  Star,
  Clock,
  TrendingUp,
  Filter,
  ArrowRight,
  Shield,
  RefreshCw,
  Zap,
} from "lucide-react";

type Service = {
  id: number;
  platform: string;
  category: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  minOrder: number;
  maxOrder: number;
  speed: string;
  quality: string;
  rating: number;
  refill: string;
};

const platforms = [
  { key: "all", label: "All Platforms", icon: TrendingUp },
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "youtube", label: "YouTube", icon: Youtube },
  { key: "tiktok", label: "TikTok", icon: Music2 },
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "twitter", label: "Twitter / X", icon: Twitter },
  { key: "telegram", label: "Telegram", icon: MessageCircle },
];

const allServices: Service[] = [
  { id: 1, platform: "instagram", category: "Followers", name: "Instagram Followers (Real)", description: "High-quality real followers with profile pictures and posts. Gradual delivery for account safety.", price: 1440, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-12h", quality: "Premium", rating: 4.9, refill: "30 days" },
  { id: 2, platform: "instagram", category: "Followers", name: "Instagram Followers (Instant)", description: "Fast delivery followers. Great for quick boosts and new accounts.", price: 800, unit: "1K", minOrder: 50, maxOrder: 500000, speed: "0-1h", quality: "Standard", rating: 4.5, refill: "No refill" },
  { id: 3, platform: "instagram", category: "Likes", name: "Instagram Likes (Real)", description: "Genuine likes from active accounts. Boosts post visibility in the algorithm.", price: 480, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-2h", quality: "Premium", rating: 4.8, refill: "Lifetime" },
  { id: 4, platform: "instagram", category: "Views", name: "Instagram Reel Views", description: "High-retention views for Instagram Reels. Helps content go viral.", price: 160, unit: "1K", minOrder: 100, maxOrder: 1000000, speed: "0-30m", quality: "Premium", rating: 4.7, refill: "No refill" },
  { id: 5, platform: "instagram", category: "Comments", name: "Instagram Custom Comments", description: "Real-looking custom comments from accounts with profile pictures.", price: 8000, unit: "100", minOrder: 10, maxOrder: 5000, speed: "1-6h", quality: "Premium", rating: 4.6, refill: "No refill" },
  { id: 6, platform: "youtube", category: "Subscribers", name: "YouTube Subscribers (Real)", description: "Real subscribers with watch history. No drop guarantee for 30 days.", price: 4000, unit: "1K", minOrder: 50, maxOrder: 100000, speed: "0-24h", quality: "Premium", rating: 4.8, refill: "30 days" },
  { id: 7, platform: "youtube", category: "Views", name: "YouTube Views (High Retention)", description: "70%+ retention views. Safe for monetization and watch hours.", price: 1920, unit: "1K", minOrder: 500, maxOrder: 1000000, speed: "0-12h", quality: "Premium", rating: 4.9, refill: "Lifetime" },
  { id: 8, platform: "youtube", category: "Likes", name: "YouTube Likes", description: "Real likes from active accounts. Helps with video ranking.", price: 1280, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.5, refill: "30 days" },
  { id: 9, platform: "youtube", category: "Watch Hours", name: "YouTube Watch Hours", description: "4000+ watch hours package for monetization eligibility.", price: 24000, unit: "1K hrs", minOrder: 1, maxOrder: 10000, speed: "1-7d", quality: "Premium", rating: 4.7, refill: "No refill" },
  { id: 10, platform: "tiktok", category: "Followers", name: "TikTok Followers (Real)", description: "Active TikTok followers. Helps boost your profile credibility.", price: 1600, unit: "1K", minOrder: 100, maxOrder: 500000, speed: "0-12h", quality: "Premium", rating: 4.6, refill: "30 days" },
  { id: 11, platform: "tiktok", category: "Views", name: "TikTok Views", description: "Fast video views delivery. Triggers the For You page algorithm.", price: 80, unit: "1K", minOrder: 500, maxOrder: 10000000, speed: "0-15m", quality: "Standard", rating: 4.8, refill: "No refill" },
  { id: 12, platform: "tiktok", category: "Likes", name: "TikTok Likes", description: "Genuine likes from real TikTok accounts worldwide.", price: 320, unit: "1K", minOrder: 50, maxOrder: 100000, speed: "0-2h", quality: "Premium", rating: 4.7, refill: "Lifetime" },
  { id: 13, platform: "tiktok", category: "Shares", name: "TikTok Shares", description: "Shares to boost virality and reach new audiences.", price: 960, unit: "1K", minOrder: 100, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.4, refill: "No refill" },
  { id: 14, platform: "facebook", category: "Page Likes", name: "Facebook Page Likes", description: "Real page likes from worldwide accounts. Permanent and guaranteed.", price: 2400, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-24h", quality: "Premium", rating: 4.5, refill: "30 days" },
  { id: 15, platform: "facebook", category: "Post Likes", name: "Facebook Post Likes", description: "Boost any post with real likes from active accounts.", price: 640, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.6, refill: "No refill" },
  { id: 16, platform: "twitter", category: "Followers", name: "Twitter Followers (Real)", description: "High-quality Twitter followers with bios and tweets.", price: 2880, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-12h", quality: "Premium", rating: 4.5, refill: "30 days" },
  { id: 17, platform: "twitter", category: "Likes", name: "Twitter Likes", description: "Real likes for your tweets. Boosts engagement metrics.", price: 560, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-3h", quality: "Standard", rating: 4.6, refill: "Lifetime" },
  { id: 18, platform: "twitter", category: "Retweets", name: "Twitter Retweets", description: "Increase tweet reach with real retweets.", price: 1120, unit: "1K", minOrder: 50, maxOrder: 20000, speed: "0-6h", quality: "Premium", rating: 4.4, refill: "No refill" },
  { id: 19, platform: "telegram", category: "Members", name: "Telegram Channel Members", description: "Real members for your Telegram channel or group.", price: 1920, unit: "1K", minOrder: 100, maxOrder: 200000, speed: "0-24h", quality: "Premium", rating: 4.7, refill: "30 days" },
  { id: 20, platform: "telegram", category: "Views", name: "Telegram Post Views", description: "Boost your Telegram post views instantly.", price: 128, unit: "1K", minOrder: 100, maxOrder: 1000000, speed: "0-30m", quality: "Standard", rating: 4.8, refill: "No refill" },
];

const qualityColor: Record<string, string> = {
  Premium: "bg-primary/10 text-primary border-primary/20",
  Standard: "bg-muted text-muted-foreground border-border",
};

const platformBrandColor: Record<string, string> = {
  instagram: "from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]",
  youtube: "from-[#FF0000] to-[#CC0000]",
  tiktok: "from-[#25F4EE] via-[#010101] to-[#FE2C55]",
  facebook: "from-[#1877F2] to-[#1565D8]",
  twitter: "from-[#1DA1F2] to-[#0d8bd9]",
  telegram: "from-[#2AABEE] to-[#229ED9]",
};

const Services = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activePlatform, setActivePlatform] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("popular");

  const filtered = allServices
    .filter((s) => activePlatform === "all" || s.platform === activePlatform)
    .filter((s) => {
      if (!search) return true;
      const q = search.toLowerCase();
      return s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || s.platform.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === "price-low") return a.price - b.price;
      if (sortBy === "price-high") return b.price - a.price;
      return b.rating - a.rating;
    });

  const handleServiceClick = (service: Service) => {
    if (user) {
      // Logged in: go to order page with service pre-selected
      navigate(`/dashboard/orders?service=${encodeURIComponent(service.name)}`);
    } else {
      // Not logged in: go to auth with redirect back
      navigate(`/auth?redirect=${encodeURIComponent(`/dashboard/orders?service=${encodeURIComponent(service.name)}`)}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="Services" />

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="font-heading text-2xl md:text-3xl font-bold text-foreground tracking-tight mb-2">
            Service Catalog
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse {allServices.length} services across {platforms.length - 1} platforms. Click any service to place an order.
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="mb-6 space-y-4"
        >
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {platforms.map((p) => (
              <button
                key={p.key}
                onClick={() => setActivePlatform(p.key)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border ${
                  activePlatform === p.key
                    ? "bg-primary text-primary-foreground border-primary shadow-professional"
                    : "bg-card text-muted-foreground border-border/60 hover:border-primary/30 hover:text-foreground"
                }`}
              >
                <p.icon className="w-3.5 h-3.5" />
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search services..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-10"
              />
            </div>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40 h-10">
                <Filter className="w-3.5 h-3.5 mr-1.5" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="popular">Most Popular</SelectItem>
                <SelectItem value="price-low">Price: Low to High</SelectItem>
                <SelectItem value="price-high">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </motion.div>

        <p className="text-xs text-muted-foreground mb-4 font-medium">
          {filtered.length} service{filtered.length !== 1 ? "s" : ""} found
        </p>

        {/* Service Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filtered.map((s, i) => (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.02 }}
              >
                <Card
                  className="shadow-professional border-border/60 hover:shadow-elevated hover:border-primary/20 hover:-translate-y-1 transition-all duration-300 cursor-pointer group h-full"
                  onClick={() => handleServiceClick(s)}
                >
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${platformBrandColor[s.platform]} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                        {(() => {
                          const P = platforms.find((p) => p.key === s.platform)?.icon;
                          return P ? <P className="w-5 h-5 text-white" /> : null;
                        })()}
                      </div>
                      <Badge variant="outline" className={`text-[10px] font-semibold ${qualityColor[s.quality]}`}>
                        {s.quality}
                      </Badge>
                    </div>

                    <h3 className="font-heading font-semibold text-sm text-card-foreground mb-1 group-hover:text-primary transition-colors">
                      {s.name}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-3 flex-1 line-clamp-2">
                      {s.description}
                    </p>

                    {/* Service details */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                        <Clock className="w-2.5 h-2.5" /> {s.speed}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                        <RefreshCw className="w-2.5 h-2.5" /> {s.refill}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                        <Shield className="w-2.5 h-2.5" /> {s.quality}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-warning fill-warning" />
                          <span className="text-xs font-semibold text-foreground">{s.rating}</span>
                        </div>
                        <span className="text-[10px] text-muted-foreground">
                          Min: {s.minOrder.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading font-bold text-sm text-primary">
                          {formatNaira(s.price, 0)}<span className="text-xs font-normal text-muted-foreground">/{s.unit}</span>
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-sm">No services match your filters. Try a different search or platform.</p>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
};

export default Services;
