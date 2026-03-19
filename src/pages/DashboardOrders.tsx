import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Plus, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

interface Order {
  id: string;
  service: string;
  platform: string;
  link: string;
  quantity: number;
  cost: number;
  status: string;
  created_at: string;
}

const statusStyles: Record<string, string> = {
  pending: "bg-warning/15 text-warning border-warning/25",
  processing: "bg-[hsl(210,92%,55%)]/15 text-[hsl(210,92%,55%)] border-[hsl(210,92%,55%)]/25",
  completed: "bg-success/15 text-success border-success/25",
  cancelled: "bg-destructive/15 text-destructive border-destructive/25",
};

const PRICE_PER_UNIT: Record<string, number> = {
  "Instagram Followers": 0.8,
  "Instagram Likes": 0.3,
  "TikTok Followers": 1.0,
  "TikTok Views": 0.1,
  "YouTube Subscribers": 2.5,
  "YouTube Views": 0.5,
  "Twitter Followers": 1.2,
};

function detectPlatform(link: string): string {
  if (link.includes("instagram.com")) return "instagram";
  if (link.includes("tiktok.com")) return "tiktok";
  if (link.includes("youtube.com") || link.includes("youtu.be")) return "youtube";
  if (link.includes("twitter.com") || link.includes("x.com")) return "twitter";
  return "instagram";
}

export default function DashboardOrders() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [link, setLink] = useState("");
  const [service, setService] = useState("Instagram Followers");
  const [quantity, setQuantity] = useState(1000);
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState("all");

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (data) setOrders(data as Order[]);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const platform = detectPlatform(link);
  const cost = (PRICE_PER_UNIT[service] || 0.5) * (quantity / 1000);

  const placeOrder = async () => {
    if (!user || !link.trim()) {
      toast({ title: "Please enter a link", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("orders").insert({
      user_id: user.id,
      service,
      platform,
      link,
      quantity,
      cost,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Order placed!" });
      setLink("");
      setQuantity(1000);
      loadOrders();
    }
  };

  const filtered = filter === "all" ? orders : orders.filter((o) => o.status === filter);

  return (
    <DashboardLayout title="Orders">
      {/* New Order Form */}
      <Card className="dash-card mb-6">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-primary" />
            <CardTitle className="text-sm">New Order</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Link</label>
              <Input
                placeholder="https://instagram.com/user"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                className="text-xs"
              />
              {link && (
                <p className="text-[10px] text-primary mt-1">Detected: {platform}</p>
              )}
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Service</label>
              <Select value={service} onValueChange={setService}>
                <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(PRICE_PER_UNIT).map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-[10px] text-muted-foreground mb-1 block">Quantity</label>
              <Input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="text-xs"
                min={100}
              />
            </div>
            <div className="flex flex-col">
              <label className="text-[10px] text-muted-foreground mb-1 block">Cost</label>
              <div className="flex items-center gap-2 flex-1">
                <span className="text-lg font-heading font-bold text-primary">${cost.toFixed(2)}</span>
                <Button size="sm" onClick={placeOrder} disabled={submitting} className="ml-auto">
                  {submitting ? "Placing..." : "Place Order"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {["all", "pending", "processing", "completed", "cancelled"].map((s) => (
          <Button
            key={s}
            size="sm"
            variant={filter === s ? "default" : "outline"}
            className="text-xs capitalize"
            onClick={() => setFilter(s)}
          >
            {s}
          </Button>
        ))}
      </div>

      {/* Orders List */}
      <Card className="dash-card">
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No orders found</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((order, i) => (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{order.service}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground">{order.platform}</span>
                      <span className="text-[10px] text-muted-foreground">·</span>
                      <span className="text-[10px] text-muted-foreground">{order.quantity} units</span>
                      <a href={order.link} target="_blank" rel="noopener noreferrer" className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                        <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold">${Number(order.cost).toFixed(2)}</span>
                    <Badge variant="outline" className={`text-[10px] ${statusStyles[order.status] || ""}`}>
                      {order.status}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground hidden sm:block">
                      {new Date(order.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
