import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatNaira } from "@/lib/utils";
import { detectCountryFromService, getUniqueCountries } from "@/lib/country-detect";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Star, Clock, ArrowRight, Shield } from "lucide-react";
import { motion } from "framer-motion";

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

export default function DashboardServices() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All");
  const [sort, setSort] = useState("popular");
  const [countryFilter, setCountryFilter] = useState("all");

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("services")
        .select("*")
        .eq("is_active", true)
        .order("sort_order");
      if (data) setServices(data as Service[]);
    };
    load();
  }, []);

  // Dynamic platforms from data
  const platformsList = ["All", ...new Set(services.map((s) => s.platform))];
  const countries = getUniqueCountries(services.map((s) => `${s.name} ${s.description} ${s.category}`));

  let filtered = services.filter((s) => {
    const matchPlatform = platform === "All" || s.platform.toLowerCase() === platform.toLowerCase();
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase());
    const matchCountry = (() => {
      if (countryFilter === "all") return true;
      const c = detectCountryFromService(s.name, s.description, s.category);
      if (countryFilter === "none") return !c;
      return c?.code === countryFilter;
    })();
    return matchPlatform && matchSearch && matchCountry;
  });

  if (sort === "price-low") filtered.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") filtered.sort((a, b) => b.price - a.price);
  else filtered.sort((a, b) => b.rating - a.rating);

  const handleServiceClick = (service: Service) => {
    navigate(`/dashboard/orders?service=${encodeURIComponent(service.name)}`);
  };

  return (
    <DashboardLayout title="Services">
      {/* Platform Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {platformsList.map((p) => (
          <Button
            key={p}
            size="sm"
            variant={platform === p ? "default" : "outline"}
            className="text-xs"
            onClick={() => setPlatform(p)}
          >
            {p}
          </Button>
        ))}
      </div>

      {/* Search & Filters Row */}
      <div className="flex gap-2 mb-6 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search services..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 text-xs" />
        </div>
        {countries.length > 0 && (
          <Select value={countryFilter} onValueChange={setCountryFilter}>
            <SelectTrigger className="w-[130px] text-xs"><SelectValue placeholder="Region" /></SelectTrigger>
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
          <SelectTrigger className="w-[140px] text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="popular">Popular</SelectItem>
            <SelectItem value="price-low">Price: Low</SelectItem>
            <SelectItem value="price-high">Price: High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="text-[10px] text-muted-foreground mb-3">{filtered.length} services found</p>

      {/* Service Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground">No services found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((s, i) => {
            const country = detectCountryFromService(s.name, s.description, s.category);
            return (
              <motion.div key={s.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card
                  className="dash-card hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group h-full"
                  onClick={() => handleServiceClick(s)}
                >
                  <CardContent className="p-4 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium group-hover:text-primary transition-colors truncate">{s.name}</p>
                        <p className="text-[10px] text-muted-foreground">{s.platform} · {s.category}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        {country && (
                          <Badge variant="outline" className="text-[9px] border-border px-1.5">
                            {country.flag}
                          </Badge>
                        )}
                        <Badge variant="outline" className={`text-[10px] ${qualityColor[s.quality] || ""}`}>
                          {s.quality}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground mb-3 line-clamp-2 flex-1">{s.description}</p>

                    <div className="flex flex-wrap gap-1 mb-2">
                      <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                        <Clock className="w-2.5 h-2.5" /> {s.speed}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                        <Shield className="w-2.5 h-2.5" /> {s.quality}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-border/50">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center gap-0.5 text-[10px]">
                          <Star className="w-3 h-3 text-primary fill-primary" /> {s.rating}
                        </span>
                        <span className="text-[9px] text-muted-foreground">Min: {s.min_order}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-heading font-bold text-primary">{formatNaira(s.price, 0)}<span className="text-[10px] font-normal text-muted-foreground">/{s.unit}</span></span>
                        <ArrowRight className="w-3 h-3 text-primary opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
