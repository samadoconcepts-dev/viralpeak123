import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatNaira } from "@/lib/utils";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Star, Clock, ArrowRight } from "lucide-react";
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
  "High Quality": "bg-success/15 text-success border-success/25",
};

const platforms = ["All", "Instagram", "TikTok", "YouTube", "Twitter"];

export default function DashboardServices() {
  const navigate = useNavigate();
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All");
  const [sort, setSort] = useState("popular");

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

  let filtered = services.filter((s) => {
    const matchPlatform = platform === "All" || s.platform.toLowerCase() === platform.toLowerCase();
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase());
    return matchPlatform && matchSearch;
  });

  if (sort === "price-low") filtered.sort((a, b) => a.price - b.price);
  else if (sort === "price-high") filtered.sort((a, b) => b.price - a.price);
  else filtered.sort((a, b) => b.rating - a.rating);

  const handleServiceClick = (service: Service) => {
    navigate(`/dashboard/orders?service=${encodeURIComponent(service.name)}`);
  };

  return (
    <DashboardLayout title="Services">
      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {platforms.map((p) => (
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
      <div className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-xs"
          />
        </div>
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-[140px] text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="popular">Popular</SelectItem>
            <SelectItem value="price-low">Price: Low</SelectItem>
            <SelectItem value="price-high">Price: High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Service Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-muted-foreground">No services found</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((s, i) => (
            <motion.div
              key={s.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card
                className="dash-card hover:border-primary/20 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer group"
                onClick={() => handleServiceClick(s)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="text-xs font-medium group-hover:text-primary transition-colors">{s.name}</p>
                      <p className="text-[10px] text-muted-foreground">{s.platform} · {s.category}</p>
                    </div>
                    <Badge variant="outline" className={`text-[10px] ${qualityColor[s.quality] || ""}`}>
                      {s.quality}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground mb-3 line-clamp-2">{s.description}</p>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-heading font-bold text-primary">{formatNaira(s.price, 0)}/{s.unit}</span>
                    <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-0.5"><Clock className="w-3 h-3" /> {s.speed}</span>
                      <span className="flex items-center gap-0.5"><Star className="w-3 h-3 text-primary" /> {s.rating}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-border">
                    <span className="text-[10px] text-muted-foreground">Min: {s.min_order} · Max: {s.max_order.toLocaleString()}</span>
                    <span className="flex items-center gap-1 text-[10px] text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      Order <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
