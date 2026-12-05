import Seo from "@/components/Seo";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatNaira } from "@/lib/utils";
import { detectCountryFromService, getUniqueCountries, CountryInfo } from "@/lib/country-detect";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import SocialBoostSection from "@/components/SocialBoostSection";
import TelegramIcon from "@/components/TelegramIcon";
import TikTokIcon from "@/components/TikTokIcon";
import RedditIcon from "@/components/RedditIcon";
import SpotifyIcon from "@/components/SpotifyIcon";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabase-paged";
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
  Facebook,
  Twitter,
  Star,
  Clock,
  TrendingUp,
  Filter,
  ArrowRight,
  Shield,
  RefreshCw,
  Apple,
} from "lucide-react";

interface Service {
  id: string;
  platform: string;
  category: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  min_order: number;
  max_order: number;
  speed: string;
  quality: string;
  rating: number;
  is_active: boolean;
}

const platformDefs = [
  { key: "all", label: "All Platforms", icon: TrendingUp },
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "youtube", label: "YouTube", icon: Youtube },
  { key: "tiktok", label: "TikTok", icon: TikTokIcon },
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "twitter", label: "Twitter / X", icon: Twitter },
  { key: "telegram", label: "Telegram", icon: TelegramIcon },
  { key: "spotify", label: "Spotify", icon: SpotifyIcon },
  { key: "apple", label: "Apple Music", icon: Apple },
  { key: "reddit", label: "Reddit", icon: RedditIcon },
];

const qualityColor: Record<string, string> = {
  Premium: "bg-primary/10 text-primary border-primary/20",
  Standard: "bg-muted text-muted-foreground border-border",
  Elite: "bg-success/10 text-success border-success/20",
};

const platformBrandColor: Record<string, string> = {
  instagram: "from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]",
  youtube: "from-[#FF0000] to-[#CC0000]",
  tiktok: "from-[#25F4EE] via-[#010101] to-[#FE2C55]",
  facebook: "from-[#1877F2] to-[#1565D8]",
  twitter: "from-[#1DA1F2] to-[#0d8bd9]",
  telegram: "from-[#2AABEE] to-[#229ED9]",
  spotify: "from-[#1DB954] to-[#191414]",
  apple: "from-[#FC3C44] to-[#000000]",
  reddit: "from-[#FF4500] to-[#FF5722]",
};

const Services = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePlatform, setActivePlatform] = useState("all");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("popular");
  const [countryFilter, setCountryFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(60);

  useEffect(() => {
    const load = async () => {
      const data = await fetchAllPaged<Service>((from, to) =>
        supabase.from("services").select("*").eq("is_active", true).eq("is_sellable", true).order("sort_order").range(from, to)
      );
      if (data) setServices(data as Service[]);
      setLoading(false);
    };
    load();
  }, []);

  // Get unique countries from all services
  const countries = getUniqueCountries(services.map((s) => `${s.name} ${s.description} ${s.category}`));

  // Get active platforms from actual data
  const activePlatforms = ["all", ...new Set(services.map((s) => s.platform.toLowerCase()))];
  const visiblePlatforms = platformDefs.filter((p) => activePlatforms.includes(p.key));

  // Categories available within the selected platform
  const categories = Array.from(
    new Set(
      services
        .filter((s) => activePlatform === "all" || s.platform.toLowerCase() === activePlatform)
        .map((s) => s.category)
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const filtered = services
    .filter((s) => activePlatform === "all" || s.platform.toLowerCase() === activePlatform)
    .filter((s) => categoryFilter === "all" || s.category === categoryFilter)
    .filter((s) => {
      if (countryFilter === "all") return true;
      const country = detectCountryFromService(s.name, s.description, s.category);
      if (countryFilter === "none") return !country;
      return country?.code === countryFilter;
    })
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
      navigate(`/dashboard/orders?service=${encodeURIComponent(service.name)}`);
    } else {
      navigate(`/auth?redirect=${encodeURIComponent(`/dashboard/orders?service=${encodeURIComponent(service.name)}`)}`);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo
        title={"Social Media Services & SMM Catalog | ViralPeak"}
        description={"Browse thousands of social media growth services: followers, likes, views, comments and subscribers across Instagram, TikTok, YouTube, Twitter and more."}
        path="/services"
        jsonLd={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "ViralPeak Service Catalog",
          url: "https://viralpeak.org/services",
          mainEntity: {
            "@type": "ItemList",
            itemListElement: platformDefs
              .filter((p) => p.key !== "all")
              .map((p, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: `${p.label} growth services`,
              })),
          },
        }}
      />
      <PageHeader title="Services" />

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="font-heading text-2xl md:text-3xl font-bold text-foreground tracking-tight mb-2">
            Service Catalog
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse {services.length} services across {new Set(services.map((s) => s.platform)).size} platforms. Click any service to place an order.
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mb-6 space-y-4">
          <h2 className="sr-only">Filter services by platform</h2>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
            {visiblePlatforms.map((p) => (
              <button
                key={p.key}
                onClick={() => { setActivePlatform(p.key); setCategoryFilter("all"); setVisibleCount(60); }}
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
              <Input placeholder="Search services..." value={search} onChange={(e) => { setSearch(e.target.value); setVisibleCount(60); }} className="pl-9 h-10" />
            </div>
            {categories.length > 1 && (
              <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setVisibleCount(60); }}>
                <SelectTrigger className="w-44 h-10">
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent className="max-h-[50vh]">
                  <SelectItem value="all">All Categories</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {countries.length > 0 && (
              <Select value={countryFilter} onValueChange={setCountryFilter}>
                <SelectTrigger className="w-36 h-10">
                  <SelectValue placeholder="Country" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">🌐 All Regions</SelectItem>
                  {countries.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.flag} {c.label}</SelectItem>
                  ))}
                  <SelectItem value="none">🔘 No Target</SelectItem>
                </SelectContent>
              </Select>
            )}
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
            {filtered.slice(0, visibleCount).map((s, i) => {
              const country = detectCountryFromService(s.name, s.description, s.category);
              return (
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
                        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${platformBrandColor[s.platform.toLowerCase()] || "from-muted to-muted"} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                          {(() => {
                            const P = platformDefs.find((p) => p.key === s.platform.toLowerCase())?.icon;
                            return P ? <P className="w-5 h-5 text-white" /> : null;
                          })()}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {country && (
                            <Badge variant="outline" className="text-[10px] font-medium border-border">
                              {country.flag} {country.label}
                            </Badge>
                          )}
                          <Badge variant="outline" className={`text-[10px] font-semibold ${qualityColor[s.quality] || qualityColor.Standard}`}>
                            {s.quality}
                          </Badge>
                        </div>
                      </div>

                      <h3 className="font-heading font-semibold text-sm text-card-foreground mb-1 group-hover:text-primary transition-colors">
                        {s.name}
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3 flex-1 line-clamp-2">
                        {s.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5 mb-3">
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                          <Clock className="w-2.5 h-2.5" /> {s.speed}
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
                          <span className="text-[10px] text-muted-foreground">Min: {s.min_order.toLocaleString()}</span>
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
              );
            })}
          </AnimatePresence>
        </div>

        {filtered.length > visibleCount && (
          <div className="text-center mt-8">
            <Button variant="outline" onClick={() => setVisibleCount((v) => v + 60)}>
              Load more services ({filtered.length - visibleCount} left)
            </Button>
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <p className="text-muted-foreground text-sm">No services match your filters. Try a different search or platform.</p>
          </div>
        )}

        <SocialBoostSection />
      </main>
      <Footer />
    </div>
  );
};

export default Services;
