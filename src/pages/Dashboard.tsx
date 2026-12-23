import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useWallet } from "@/contexts/WalletContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ShoppingCart,
  TrendingUp,
  DollarSign,
  Wallet,
  ArrowUpRight,
  Sparkles,
  Clock,
  Rocket,
  Target,
  Layers,
  Crown,
} from "lucide-react";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar,
} from "recharts";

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
  failed: "bg-destructive/15 text-destructive border-destructive/25",
};

export default function Dashboard() {
  const { user } = useAuth();
  const { balance } = useWallet();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [spentToday, setSpentToday] = useState(0);
  const [plan, setPlan] = useState<{ plan_name: string; status: string; current_period_end: string | null } | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    const { data: recent } = await supabase
      .from("orders").select("*").eq("user_id", user.id)
      .order("created_at", { ascending: false }).limit(5);
    if (recent) setOrders(recent as Order[]);

    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const { data: allOrd } = await supabase
      .from("orders").select("id, cost, status, created_at").eq("user_id", user.id)
      .gte("created_at", twoWeeksAgo.toISOString()).order("created_at", { ascending: true });
    if (allOrd) setAllOrders(allOrd as Order[]);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const { data: todayTxns } = await supabase
      .from("transactions").select("amount").eq("user_id", user.id)
      .eq("type", "spend").eq("status", "completed").gte("created_at", todayStart.toISOString());
    setSpentToday((todayTxns || []).reduce((s, t) => s + Math.abs(Number(t.amount)), 0));
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  useEffect(() => {
    if (!user) return;
    supabase.functions
      .invoke("subscription-billing", { body: { action: "get" } })
      .then(({ data }) => setPlan((data as any)?.subscription ?? null));
  }, [user]);

  const chartData = useMemo(() => {
    const buckets: Record<string, { orders: number; spend: number }> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en", { month: "short", day: "numeric" });
      buckets[key] = { orders: 0, spend: 0 };
    }
    for (const o of allOrders) {
      const key = new Date(o.created_at).toLocaleDateString("en", { month: "short", day: "numeric" });
      if (buckets[key]) { buckets[key].orders += 1; buckets[key].spend += Number(o.cost); }
    }
    return Object.entries(buckets).map(([date, v]) => ({ date, ...v }));
  }, [allOrders]);

  const totalOrders = allOrders.length;
  const activeOrders = orders.filter((o) => o.status === "pending" || o.status === "processing").length;

  const stats = [
    { label: "Total Orders", value: totalOrders.toString(), icon: ShoppingCart, change: totalOrders > 0 ? `${totalOrders} total` : "No orders", up: totalOrders > 0 },
    { label: "Active Orders", value: activeOrders.toString(), icon: Clock, change: activeOrders > 0 ? "In progress" : "None", up: activeOrders > 0 },
    { label: "Spent Today", value: formatNaira(spentToday), icon: DollarSign, change: spentToday > 0 ? "Today" : formatNaira(0) + " today", up: spentToday > 0 },
    { label: "Wallet Balance", value: formatNaira(balance), icon: Wallet, change: "Top up", up: false },
  ];

  const hasOrders = totalOrders > 0;

  const insights = useMemo(() => {
    if (!hasOrders) {
      return [
        { icon: Rocket, text: "Welcome! Start by placing your first order from the Services page.", color: "text-primary" },
        { icon: Wallet, text: "Fund your wallet to get started. Minimum deposit is ₦100.", color: "text-success" },
        { icon: Target, text: "Explore our service catalogue to find the best growth options.", color: "text-info" },
      ];
    }
    const completed = allOrders.filter((o) => o.status === "completed").length;
    const failed = allOrders.filter((o) => o.status === "failed").length;
    const result = [];
    if (completed > 0) result.push({ icon: Sparkles, text: `${completed} orders completed successfully in the last 2 weeks.`, color: "text-success" });
    if (failed > 0) result.push({ icon: TrendingUp, text: `${failed} orders failed. Check service mappings or try different providers.`, color: "text-warning" });
    if (activeOrders > 0) result.push({ icon: Clock, text: `${activeOrders} orders currently being processed.`, color: "text-primary" });
    if (result.length === 0) result.push({ icon: Sparkles, text: "All your recent orders are on track!", color: "text-success" });
    return result;
  }, [hasOrders, allOrders, activeOrders]);

  return (
    <DashboardLayout title="Dashboard">
      {/* Mobile Quick Actions */}
      <div className="grid grid-cols-2 gap-3 mb-4 lg:hidden">
        <Button className="h-12 gap-2 text-sm font-semibold" onClick={() => navigate("/dashboard/orders")}>
          <ShoppingCart className="w-4 h-4" /> Place Order
        </Button>
        <Button variant="outline" className="h-12 gap-2 text-sm font-semibold" onClick={() => navigate("/dashboard/services")}>
          <Layers className="w-4 h-4" /> Service Catalogue
        </Button>
      </div>

      {/* Subscription status */}
      <Card className="dash-card mb-4">
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <Crown className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {plan ? `${plan.plan_name} plan` : "Pay as you go"}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {plan
                ? `${plan.status === "cancelled" ? "Access until" : "Renews"} ${plan.current_period_end ? new Date(plan.current_period_end).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" }) : "-"}`
                : "No active subscription. Volume discounts still apply automatically."}
            </p>
          </div>
          {plan && (
            <Badge variant="outline" className={plan.status === "active" ? "bg-success/15 text-success border-success/25" : "bg-warning/15 text-warning border-warning/25"}>
              {plan.status}
            </Badge>
          )}
          <Button size="sm" variant="outline" className="ml-auto rounded-lg" onClick={() => navigate("/dashboard/subscription")}>
            {plan ? "Manage plan" : "View plans"}
          </Button>
        </CardContent>
      </Card>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="dash-card">
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                    <stat.icon className="w-4 h-4 text-primary" />
                  </div>
                  <span className={`text-[10px] font-medium flex items-center gap-0.5 ${stat.up ? "text-success" : "text-muted-foreground"}`}>
                    {stat.up && <ArrowUpRight className="w-3 h-3" />}
                    {stat.change}
                  </span>
                </div>
                <p className="text-xl font-heading font-bold text-foreground">{stat.value}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Card className="dash-card lg:col-span-2">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Order Activity</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[220px]">
              {!hasOrders ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No order data yet</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(225, 20%, 14%)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(225, 25%, 9%)", border: "1px solid hsl(225, 20%, 14%)", borderRadius: "8px", fontSize: "12px" }} />
                    <Area type="monotone" dataKey="orders" stroke="hsl(45, 93%, 47%)" fill="url(#colorOrders)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dash-card">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm font-semibold">Insights</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.map((insight, i) => (
              <motion.div key={i} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.1 }} className="flex gap-2.5 p-2.5 rounded-lg bg-muted/50 border border-border">
                <insight.icon className={`w-4 h-4 mt-0.5 shrink-0 ${insight.color}`} />
                <p className="text-[11px] leading-relaxed text-foreground/80">{insight.text}</p>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="dash-card mb-6">
        <CardHeader className="pb-2"><CardTitle className="text-sm font-semibold">Daily Spend</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[180px]">
            {!hasOrders ? (
              <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No spend data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(225, 20%, 14%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "hsl(225, 25%, 9%)", border: "1px solid hsl(225, 20%, 14%)", borderRadius: "8px", fontSize: "12px" }} />
                  <Bar dataKey="spend" fill="hsl(160, 84%, 39%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="dash-card">
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-sm font-semibold">Recent Orders</CardTitle>
          <Button variant="ghost" size="sm" className="text-xs text-primary" asChild>
            <a href="/dashboard/orders">View all</a>
          </Button>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingCart className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No orders yet</p>
              <Button size="sm" className="mt-3" asChild>
                <a href="/dashboard/orders">Place your first order</a>
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              {orders.map((order) => (
                <div key={order.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                  <div className="min-w-0">
                    <p className="text-xs font-medium truncate">{order.service}</p>
                    <p className="text-[10px] text-muted-foreground">{order.platform} · {order.quantity} units</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-semibold">{formatNaira(order.cost)}</span>
                    <Badge variant="outline" className={`text-[10px] ${statusStyles[order.status] || ""}`}>
                      {order.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
