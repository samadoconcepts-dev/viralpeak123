import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { fetchAllPaged } from "@/lib/supabase-paged";
import { formatNaira } from "@/lib/utils";
import { detectCountryFromService, getUniqueCountries } from "@/lib/country-detect";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search, Star, Clock, ArrowRight, Shield, SlidersHorizontal,
  Instagram, Youtube, Facebook, Twitter, Globe,
} from "lucide-react";
import { motion } from "framer-motion";
import SocialBoostSection from "@/components/SocialBoostSection";
import TelegramIcon from "@/components/TelegramIcon";
import TikTokIcon from "@/components/TikTokIcon";
import RedditIcon from "@/components/RedditIcon";
import SpotifyIcon from "@/components/SpotifyIcon";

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

const qualityColor: Record<string, string> = {
  Premium: "bg-primary/15 text-primary border-primary/25",
  Standard: "bg-muted text-muted-foreground border-border",
  Elite: "bg-success/15 text-success border-success/25",
};

const platformMeta: Record<string, { icon: any; bg: string; label: string }> = {
  instagram: { icon: Instagram, bg: "bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]", label: "Instagram" },
  youtube: { icon: Youtube, bg: "bg-[#FF0000]", label: "YouTube" },
  tiktok: { icon: TikTokIcon, bg: "bg-[#010101]", label: "TikTok" },
  facebook: { icon: Facebook, bg: "bg-[#1877F2]", label: "Facebook" },
  twitter: { icon: Twitter, bg: "bg-[#1DA1F2]", label: "Twitter / X" },
  telegram: { icon: TelegramIcon, bg: "bg-[#2AABEE]", label: "Telegram" },
  spotify: { icon: SpotifyIcon, bg: "bg-[#1DB954]", label: "Spotify" },
  reddit: { icon: RedditIcon, bg: "bg-[#FF4500]", label: "Reddit" },
};

const getPlatformMeta = (p: string) => {
  const key = p.toLowerCase().replace(/\s|\/x/g, "");
  return platformMeta[key] || { icon: Globe, bg: "bg-muted", label: p };
};

export default function DashboardServices() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All");
  const [sort, setSort] = useState("popular");
  const [countryFilter, setCountryFilter] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [category, setCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(60);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchAllPaged<Service>((from, to) =>
        supabase.from("services").select("*").eq("is_active", true).eq("is_sellable", true).order("sort_order").range(from, to)
      );
      if (data) setServices(data as Service[]);
      setLoading(false);
    };
    load();
  }, []);

  // Dynamic platforms from data
  const platformsList = ["All", ...new Set(services.map((s) => s.platform))];
  const countries = getUniqueCountries(services.map((s) => `${s.name} ${s.description} ${s.category}`));

  // Categories within the selected platform
  const categoryList = Array.from(
    new Set(
      services
        .filter((s) => platform === "All" || s.platform.toLowerCase() === platform.toLowerCase())
        .map((s) => s.category)
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const selectPlatform = (p: string) => {
    setPlatform(p);
    setCategory("all");
    setVisibleCount(60);
  };

  // Group services by platform for the hero grid
  const platformStats = platformsList
    .filter((p) => p !== "All")
    .map((p) => {
      const items = services.filter((s) => s.platform.toLowerCase() === p.toLowerCase());
      const cats = Array.from(new Set(items.map((i) => i.category))).slice(0, 4);
      return { platform: p, count: items.length, categories: cats };
    });

  let filtered = services.filter((s) => {
    const matchPlatform = platform === "All" || s.platform.toLowerCase() === platform.toLowerCase();
    const matchCategory = category === "all" || s.category === category;
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase());
    const matchCountry = (() => {
      if (countryFilter === "all") return true;
      const c = detectCountryFromService(s.name, s.description, s.category);
      if (countryFilter === "none") return !c;
      return c?.code === countryFilter;
    })();
    return matchPlatform && matchCategory && matchSearch && matchCountry;
  });

  if (sort === "price-low") filtered.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") filtered.sort((a, b) => b.price - a.price);
  else filtered.sort((a, b) => b.rating - a.rating);

  const handleServiceClick = (service: Service) => {
    navigate(`/dashboard/orders?service=${encodeURIComponent(service.name)}`);
  };

  return (
    <DashboardLayout title="Services">
      <div className="w-full max-w-full overflow-x-hidden box-border">
        {/* Hero header */}
        <div className="text-center mb-6 sm:mb-10">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">
            Our Services
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            All Major <span className="text-gradient-primary">Platforms</span> Covered
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            Pick a platform to explore services, or search below for something specific.
          </p>
        </div>

        {/* Platform cards (homepage-style) */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-8">
            {platformStats.map((p, i) => {
              const meta = getPlatformMeta(p.platform);
              const Icon = meta.icon;
              const isActive = platform.toLowerCase() === p.platform.toLowerCase();
              return (
                <motion.button
                  key={p.platform}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => selectPlatform(p.platform)}
                  className={`text-left rounded-xl border bg-card p-2 sm:p-5 transition-all duration-300 group hover:-translate-y-1 hover:shadow-elevated min-w-0 flex flex-col items-center sm:items-start text-center sm:text-left ${
                    isActive ? "border-primary/50 dash-card-glow" : "border-border hover:border-primary/25"
                  }`}
                >
                  <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl ${meta.bg} flex items-center justify-center mb-1.5 sm:mb-3 shadow-sm group-hover:scale-110 transition-transform`}>
                    <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                  </div>
                  <h3 className="font-heading font-semibold text-[11px] sm:text-base text-foreground mb-1 group-hover:text-primary transition-colors truncate w-full">
                    {meta.label}
                  </h3>
                  <p className="hidden sm:block text-xs text-muted-foreground mb-3 truncate">
                    {p.count} service{p.count === 1 ? "" : "s"} available
                  </p>
                  <div className="hidden sm:flex flex-wrap gap-1.5">
                    {p.categories.map((c) => (
                      <span
                        key={c}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border truncate max-w-full"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}

        {/* Social Boost features */}
        <SocialBoostSection className="py-0 mb-8" />

        {/* Browse section */}
        <div className="rounded-xl border border-border bg-card/50 p-3 sm:p-5 mb-4">
          {/* Horizontal scroll category pills */}
          <div className="-mx-3 sm:mx-0 px-3 sm:px-0 mb-3">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none [-webkit-overflow-scrolling:touch]">
              {platformsList.map((p) => (
                <Button
                  key={p}
                  size="sm"
                  variant={platform === p ? "default" : "outline"}
                  className="text-xs shrink-0 capitalize min-h-[36px]"
                  onClick={() => selectPlatform(p)}
                >
                  {p}
                </Button>
              ))}
            </div>
          </div>

          {/* Search + filter toggle */}
          <div className="flex gap-2 items-stretch">
            <div className="relative flex-1 min-w-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search services..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setVisibleCount(60); }}
                className="pl-9 text-sm min-h-[44px] w-full"
              />
            </div>
            <Button
              variant="outline"
              size="icon"
              className="sm:hidden shrink-0 min-h-[44px] min-w-[44px]"
              onClick={() => setShowFilters((v) => !v)}
              aria-label="Toggle filters"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </Button>
            <div className="hidden sm:flex gap-2">
              {categoryList.length > 1 && (
                <Select value={category} onValueChange={(v) => { setCategory(v); setVisibleCount(60); }}>
                  <SelectTrigger className="w-[170px] text-xs min-h-[44px]"><SelectValue placeholder="Category" /></SelectTrigger>
                  <SelectContent className="max-h-[50vh]">
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryList.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {countries.length > 0 && (
                <Select value={countryFilter} onValueChange={setCountryFilter}>
                  <SelectTrigger className="w-[140px] text-xs min-h-[44px]"><SelectValue placeholder="Region" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">🌐 All</SelectItem>
                    {countries.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.flag} {c.label}</SelectItem>
                    ))}
                    <SelectItem value="none">🔘 No Target</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger className="w-[140px] text-xs min-h-[44px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Popular</SelectItem>
                  <SelectItem value="price-low">Price: Low</SelectItem>
                  <SelectItem value="price-high">Price: High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Mobile collapsible filters */}
          {showFilters && (
            <div className="grid grid-cols-1 gap-2 mt-3 sm:hidden">
              {categoryList.length > 1 && (
                <Select value={category} onValueChange={(v) => { setCategory(v); setVisibleCount(60); }}>
                  <SelectTrigger className="text-xs min-h-[44px] w-full"><SelectValue placeholder="Category" /></SelectTrigger>
                  <SelectContent className="max-h-[50vh]">
                    <SelectItem value="all">All Categories</SelectItem>
                    {categoryList.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {countries.length > 0 && (
                <Select value={countryFilter} onValueChange={setCountryFilter}>
                  <SelectTrigger className="text-xs min-h-[44px] w-full"><SelectValue placeholder="Region" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">🌐 All</SelectItem>
                    {countries.map((c) => (
                      <SelectItem key={c.code} value={c.code}>{c.flag} {c.label}</SelectItem>
                    ))}
                    <SelectItem value="none">🔘 No Target</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Select value={sort} onValueChange={setSort}>
                <SelectTrigger className="text-xs min-h-[44px] w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="popular">Popular</SelectItem>
                  <SelectItem value="price-low">Price: Low</SelectItem>
                  <SelectItem value="price-high">Price: High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>

        <p className="text-[11px] text-muted-foreground mb-3 px-1">{filtered.length} services found</p>

        {/* Service results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-44 rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-border rounded-xl">
            <Search className="w-8 h-8 text-muted-foreground mx-auto mb-2 opacity-60" />
            <p className="text-sm font-medium text-foreground mb-1">No services found</p>
            <p className="text-xs text-muted-foreground">Try changing your search or filters</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.slice(0, visibleCount).map((s, i) => {
              const country = detectCountryFromService(s.name, s.description, s.category);
              return (
                <motion.div key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}>
                  <Card
                    className="dash-card hover:border-primary/30 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group h-full overflow-hidden"
                    onClick={() => handleServiceClick(s)}
                  >
                    <CardContent className="p-4 flex flex-col h-full gap-3 min-w-0">
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors break-words leading-snug">
                            {s.name}
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5 capitalize">{s.platform} · {s.category}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {country && (
                            <Badge variant="outline" className="text-[10px] border-border px-1.5">
                              {country.flag}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] text-muted-foreground line-clamp-2 break-words flex-1">{s.description}</p>

                      <div className="flex flex-wrap gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                          <Clock className="w-3 h-3" /> {s.speed}
                        </span>
                        <Badge variant="outline" className={`text-[10px] ${qualityColor[s.quality] || ""}`}>
                          <Shield className="w-3 h-3 mr-1" /> {s.quality}
                        </Badge>
                        <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border">
                          <Star className="w-3 h-3 text-primary fill-primary" /> {s.rating}
                        </span>
                      </div>

                      <div className="flex items-center justify-between pt-3 border-t border-border/50 gap-2 flex-wrap">
                        <div className="min-w-0">
                          <p className="text-[10px] text-muted-foreground">Min order: {s.min_order}</p>
                          <p className="text-base font-heading font-bold text-primary leading-tight">
                            {formatNaira(s.price, 0)}
                            <span className="text-[10px] font-normal text-muted-foreground">/{s.unit}</span>
                          </p>
                        </div>
                        <Button size="sm" className="shrink-0 h-8 text-xs gap-1">
                          Order Now <ArrowRight className="w-3 h-3" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {!loading && filtered.length > visibleCount && (
          <div className="text-center mt-6">
            <Button variant="outline" onClick={() => setVisibleCount((v) => v + 60)}>
              Load more services ({filtered.length - visibleCount} left)
            </Button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
