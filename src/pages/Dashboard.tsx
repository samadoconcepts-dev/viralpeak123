import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  ShoppingCart,
  CheckCircle2,
  Plus,
  TrendingUp,
  Package,
  CreditCard,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

const PRICE_PER_UNIT: Record<string, number> = {
  followers: 0.0009,
  likes: 0.0007,
  views: 0.0005,
  comments: 0.0015,
};

const statusStyles: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  processing: "bg-accent text-accent-foreground border-primary/20",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const statusLabel: Record<string, string> = {
  completed: "Completed",
  processing: "In Progress",
  pending: "Pending",
  cancelled: "Cancelled",
};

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

const Dashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState("");
  const [platform, setPlatform] = useState("");
  const [service, setService] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);

  const estimatedCost = service && quantity ? (PRICE_PER_UNIT[service] ?? 0) * Number(quantity) : 0;

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);
    setOrders((data as Order[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const placeOrder = async () => {
    if (!user) return;
    if (!platform || !service || !link.trim() || !quantity || Number(quantity) < 1) {
      toast({ title: "Missing fields", description: "Please fill in all fields.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const serviceName = `${platform.charAt(0).toUpperCase() + platform.slice(1)} ${service.charAt(0).toUpperCase() + service.slice(1)}`;
    const { error } = await supabase.from("orders").insert({
      user_id: user.id,
      service: serviceName,
      platform,
      link: link.trim(),
      quantity: Number(quantity),
      cost: estimatedCost,
      status: "pending",
    });
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Order placed!", description: `${serviceName} × ${Number(quantity).toLocaleString()}` });
      setLink("");
      setQuantity("");
      setPlatform("");
      setService("");
      loadOrders();
    }
    setSubmitting(false);
  };

  const completedCount = orders.filter((o) => o.status === "completed").length;
  const totalSpent = orders.reduce((s, o) => s + Number(o.cost), 0);

  const statCards = [
    { icon: Wallet, label: "Balance", value: "$124.50", accent: true },
    { icon: ShoppingCart, label: "Total Orders", value: String(orders.length), accent: false },
    { icon: CheckCircle2, label: "Completed", value: String(completedCount), accent: false },
    { icon: TrendingUp, label: "Spent", value: `$${totalSpent.toFixed(2)}`, accent: false },
  ];

  return (
    <div className="min-h-screen bg-background">
      <PageHeader title="Dashboard" />

      <main className="container mx-auto px-4 py-8 space-y-6 max-w-6xl">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className={`shadow-professional ${s.accent ? "border-primary/20" : "border-border/60"}`}>
                <CardContent className="flex items-center gap-3.5 p-4 md:p-5">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${s.accent ? "gradient-primary" : "bg-accent"}`}>
                    <s.icon className={`w-4.5 h-4.5 ${s.accent ? "text-primary-foreground" : "text-primary"}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                    <p className="font-heading text-lg md:text-xl font-bold text-foreground truncate">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* Quick Order */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card className="shadow-professional border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                    <Plus className="w-4 h-4 text-primary" />
                  </div>
                  New Order
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Platform</label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Select platform" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="twitter">Twitter / X</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="telegram">Telegram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Service</label>
                  <Select value={service} onValueChange={setService}>
                    <SelectTrigger className="h-10"><SelectValue placeholder="Select service" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="followers">Followers</SelectItem>
                      <SelectItem value="likes">Likes</SelectItem>
                      <SelectItem value="views">Views</SelectItem>
                      <SelectItem value="comments">Comments</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Link</label>
                  <Input placeholder="https://instagram.com/profile" value={link} onChange={(e) => setLink(e.target.value)} className="h-10" />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Quantity</label>
                  <Input type="number" placeholder="1000" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className="h-10" />
                </div>
                <div className="bg-accent/60 rounded-lg p-3 flex items-center justify-between border border-primary/10">
                  <span className="text-xs text-muted-foreground font-medium">Estimated Cost</span>
                  <span className="font-heading font-bold text-primary text-sm">${estimatedCost.toFixed(2)}</span>
                </div>
                <Button className="w-full h-10 gap-2 rounded-lg font-semibold" onClick={placeOrder} disabled={submitting}>
                  <ShoppingCart className="w-4 h-4" />
                  {submitting ? "Placing..." : "Place Order"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Order History */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="lg:col-span-2">
            <Card className="shadow-professional border-border/60">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                      <Package className="w-4 h-4 text-primary" />
                    </div>
                    Order History
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-medium">{orders.length} total</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto -mx-6 px-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60">
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Service</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider hidden sm:table-cell">Qty</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Status</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider hidden md:table-cell">Date</th>
                        <th className="text-right py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr><td colSpan={5} className="py-8 text-center text-muted-foreground text-sm">No orders yet. Place your first order!</td></tr>
                      ) : (
                        orders.map((order, idx) => (
                          <tr key={order.id} className={`hover:bg-muted/30 transition-colors ${idx < orders.length - 1 ? "border-b border-border/30" : ""}`}>
                            <td className="py-3 px-2 font-medium text-foreground text-sm">{order.service}</td>
                            <td className="py-3 px-2 text-muted-foreground text-sm hidden sm:table-cell">{order.quantity.toLocaleString()}</td>
                            <td className="py-3 px-2">
                              <Badge variant="outline" className={`text-[10px] font-semibold px-2 py-0.5 ${statusStyles[order.status] ?? ""}`}>
                                {statusLabel[order.status] ?? order.status}
                              </Badge>
                            </td>
                            <td className="py-3 px-2 text-muted-foreground text-sm hidden md:table-cell">{new Date(order.created_at).toLocaleDateString()}</td>
                            <td className="py-3 px-2 text-right font-semibold text-foreground text-sm">${Number(order.cost).toFixed(2)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Add Funds */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <Card className="shadow-professional border-border/60">
            <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-heading font-semibold text-sm text-foreground">Add Funds</p>
                  <p className="text-xs text-muted-foreground">Min. $1.00. Instant via crypto, cards, or PayPal.</p>
                </div>
              </div>
              <div className="flex gap-2.5 w-full sm:w-auto">
                <Input placeholder="$10.00" className="w-24 h-10" />
                <Button className="gap-2 h-10 rounded-lg font-semibold">
                  <Plus className="w-4 h-4" />
                  Add Funds
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;
