import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Search,
  Instagram,
  Youtube,
  Music2,
  Facebook,
  Twitter,
  MessageCircle,
  Zap,
  ArrowLeft,
  ShoppingCart,
  Star,
  Clock,
  TrendingUp,
  Filter,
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
  { id: 1, platform: "instagram", category: "Followers", name: "Instagram Followers (Real)", description: "High-quality real followers with profile pictures and posts. Gradual delivery for account safety.", price: 0.90, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-12h", quality: "Premium", rating: 4.9 },
  { id: 2, platform: "instagram", category: "Followers", name: "Instagram Followers (Instant)", description: "Fast delivery followers. Great for quick boosts and new accounts.", price: 0.50, unit: "1K", minOrder: 50, maxOrder: 500000, speed: "0-1h", quality: "Standard", rating: 4.5 },
  { id: 3, platform: "instagram", category: "Likes", name: "Instagram Likes (Real)", description: "Genuine likes from active accounts. Boosts post visibility in the algorithm.", price: 0.30, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-2h", quality: "Premium", rating: 4.8 },
  { id: 4, platform: "instagram", category: "Views", name: "Instagram Reel Views", description: "High-retention views for Instagram Reels. Helps content go viral.", price: 0.10, unit: "1K", minOrder: 100, maxOrder: 1000000, speed: "0-30m", quality: "Premium", rating: 4.7 },
  { id: 5, platform: "instagram", category: "Comments", name: "Instagram Custom Comments", description: "Real-looking custom comments from accounts with profile pictures.", price: 5.00, unit: "100", minOrder: 10, maxOrder: 5000, speed: "1-6h", quality: "Premium", rating: 4.6 },
  { id: 6, platform: "youtube", category: "Subscribers", name: "YouTube Subscribers (Real)", description: "Real subscribers with watch history. No drop guarantee for 30 days.", price: 2.50, unit: "1K", minOrder: 50, maxOrder: 100000, speed: "0-24h", quality: "Premium", rating: 4.8 },
  { id: 7, platform: "youtube", category: "Views", name: "YouTube Views (High Retention)", description: "70%+ retention views. Safe for monetization and watch hours.", price: 1.20, unit: "1K", minOrder: 500, maxOrder: 1000000, speed: "0-12h", quality: "Premium", rating: 4.9 },
  { id: 8, platform: "youtube", category: "Likes", name: "YouTube Likes", description: "Real likes from active accounts. Helps with video ranking.", price: 0.80, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.5 },
  { id: 9, platform: "youtube", category: "Watch Hours", name: "YouTube Watch Hours", description: "4000+ watch hours package for monetization eligibility.", price: 15.00, unit: "1K hrs", minOrder: 1, maxOrder: 10000, speed: "1-7d", quality: "Premium", rating: 4.7 },
  { id: 10, platform: "tiktok", category: "Followers", name: "TikTok Followers (Real)", description: "Active TikTok followers. Helps boost your profile credibility.", price: 1.00, unit: "1K", minOrder: 100, maxOrder: 500000, speed: "0-12h", quality: "Premium", rating: 4.6 },
  { id: 11, platform: "tiktok", category: "Views", name: "TikTok Views", description: "Fast video views delivery. Triggers the For You page algorithm.", price: 0.05, unit: "1K", minOrder: 500, maxOrder: 10000000, speed: "0-15m", quality: "Standard", rating: 4.8 },
  { id: 12, platform: "tiktok", category: "Likes", name: "TikTok Likes", description: "Genuine likes from real TikTok accounts worldwide.", price: 0.20, unit: "1K", minOrder: 50, maxOrder: 100000, speed: "0-2h", quality: "Premium", rating: 4.7 },
  { id: 13, platform: "tiktok", category: "Shares", name: "TikTok Shares", description: "Shares to boost virality and reach new audiences.", price: 0.60, unit: "1K", minOrder: 100, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.4 },
  { id: 14, platform: "facebook", category: "Page Likes", name: "Facebook Page Likes", description: "Real page likes from worldwide accounts. Permanent and guaranteed.", price: 1.50, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-24h", quality: "Premium", rating: 4.5 },
  { id: 15, platform: "facebook", category: "Post Likes", name: "Facebook Post Likes", description: "Boost any post with real likes from active accounts.", price: 0.40, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-6h", quality: "Standard", rating: 4.6 },
  { id: 16, platform: "twitter", category: "Followers", name: "Twitter Followers (Real)", description: "High-quality Twitter followers with bios and tweets.", price: 1.80, unit: "1K", minOrder: 100, maxOrder: 100000, speed: "0-12h", quality: "Premium", rating: 4.5 },
  { id: 17, platform: "twitter", category: "Likes", name: "Twitter Likes", description: "Real likes for your tweets. Boosts engagement metrics.", price: 0.35, unit: "1K", minOrder: 50, maxOrder: 50000, speed: "0-3h", quality: "Standard", rating: 4.6 },
  { id: 18, platform: "twitter", category: "Retweets", name: "Twitter Retweets", description: "Increase tweet reach with real retweets.", price: 0.70, unit: "1K", minOrder: 50, maxOrder: 20000, speed: "0-6h", quality: "Premium", rating: 4.4 },
  { id: 19, platform: "telegram", category: "Members", name: "Telegram Channel Members", description: "Real members for your Telegram channel or group.", price: 1.20, unit: "1K", minOrder: 100, maxOrder: 200000, speed: "0-24h", quality: "Premium", rating: 4.7 },
  { id: 20, platform: "telegram", category: "Views", name: "Telegram Post Views", description: "Boost your Telegram post views instantly.", price: 0.08, unit: "1K", minOrder: 100, maxOrder: 1000000, speed: "0-30m", quality: "Standard", rating: 4.8 },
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
  const [activePlatform, setActivePlatform] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("popular");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [orderLink, setOrderLink] = useState("");
  const [orderQty, setOrderQty] = useState("");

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
      return b.rating - a.rating; // popular
    });

  const qty = parseInt(orderQty) || 0;
  const estimatedCost = selectedService ? ((qty / (selectedService.unit.includes("hrs") ? 1 : 1000)) * selectedService.price).toFixed(2) : "0.00";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" />
            Home
          </a>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">Services</span>
          </div>
          <Button size="sm" className="rounded-lg shadow-professional" asChild>
            <a href="/dashboard">Dashboard</a>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Title */}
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
          {/* Platform pills */}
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

          {/* Search + Sort */}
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

        {/* Results count */}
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
                  className="shadow-professional border-border/60 hover:shadow-elevated hover:border-primary/20 transition-all duration-300 cursor-pointer group h-full"
                  onClick={() => {
                    setSelectedService(s);
                    setOrderQty(String(s.minOrder));
                    setOrderLink("");
                  }}
                >
                  <CardContent className="p-5 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-3">
                      <div className={`w-8 h-8 rounded-md bg-gradient-to-br ${platformBrandColor[s.platform]} flex items-center justify-center shadow-sm`}>
                        {(() => {
                          const P = platforms.find((p) => p.key === s.platform)?.icon;
                          return P ? <P className="w-4 h-4 text-white" /> : null;
                        })()}
                      </div>
                      <Badge variant="outline" className={`text-[10px] font-semibold ${qualityColor[s.quality]}`}>
                        {s.quality}
                      </Badge>
                    </div>

                    <h3 className="font-heading font-semibold text-sm text-card-foreground mb-1 group-hover:text-primary transition-colors">
                      {s.name}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed mb-4 flex-1 line-clamp-2">
                      {s.description}
                    </p>

                    <div className="flex items-center justify-between pt-3 border-t border-border/50">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Star className="w-3 h-3 text-warning fill-warning" />
                          <span className="text-xs font-semibold text-foreground">{s.rating}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">{s.speed}</span>
                        </div>
                      </div>
                      <span className="font-heading font-bold text-sm text-primary">
                        ${s.price.toFixed(2)}<span className="text-xs font-normal text-muted-foreground">/{s.unit}</span>
                      </span>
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

      {/* Order Dialog */}
      <Dialog open={!!selectedService} onOpenChange={(open) => !open && setSelectedService(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading text-lg">Place Order</DialogTitle>
            <DialogDescription className="text-sm">
              {selectedService?.name}
            </DialogDescription>
          </DialogHeader>

          {selectedService && (
            <div className="space-y-4 mt-2">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-accent/50 border border-primary/10">
                <div className={`w-9 h-9 rounded-md bg-gradient-to-br ${platformBrandColor[selectedService.platform]} flex items-center justify-center`}>
                  {(() => {
                    const P = platforms.find((p) => p.key === selectedService.platform)?.icon;
                    return P ? <P className="w-4 h-4 text-white" /> : null;
                  })()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{selectedService.name}</p>
                  <p className="text-xs text-muted-foreground">
                    ${selectedService.price.toFixed(2)} / {selectedService.unit} · {selectedService.speed}
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Link</label>
                <Input
                  placeholder="Enter your profile or post URL"
                  value={orderLink}
                  onChange={(e) => setOrderLink(e.target.value)}
                  className="h-10"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">
                  Quantity ({selectedService.minOrder.toLocaleString()} - {selectedService.maxOrder.toLocaleString()})
                </label>
                <Input
                  type="number"
                  placeholder={String(selectedService.minOrder)}
                  value={orderQty}
                  onChange={(e) => setOrderQty(e.target.value)}
                  min={selectedService.minOrder}
                  max={selectedService.maxOrder}
                  className="h-10"
                />
              </div>

              <div className="bg-accent/60 rounded-lg p-3 flex items-center justify-between border border-primary/10">
                <span className="text-xs text-muted-foreground font-medium">Estimated Cost</span>
                <span className="font-heading font-bold text-primary">${estimatedCost}</span>
              </div>

              <Button className="w-full h-10 gap-2 rounded-lg font-semibold">
                <ShoppingCart className="w-4 h-4" />
                Place Order
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Footer />
    </div>
  );
};

export default Services;
