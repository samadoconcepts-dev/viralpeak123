import { useEffect, useState, useCallback } from "react";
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
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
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
};

const mockChartData = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (13 - i));
  return {
    date: d.toLocaleDateString("en", { month: "short", day: "numeric" }),
    orders: Math.floor(Math.random() * 30) + 5,
    spend: Math.floor(Math.random() * 200) + 20,
  };
});

const aiInsights = [
  { type: "tip", icon: Sparkles, text: "Your Instagram engagement grew 12% this week. Consider increasing follower campaigns.", color: "text-primary" },
  { type: "warning", icon: AlertTriangle, text: "2 orders have high drop rates. Review service quality before reordering.", color: "text-warning" },
  { type: "success", icon: CheckCircle, text: "All active orders are on track for delivery within estimated timeframes.", color: "text-success" },
];

export default function Dashboard() {
  const { user } = useAuth();
  const { balance } = useWallet();
  const [orders, setOrders] = useState<Order[]>([]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    if (data) setOrders(data as Order[]);
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const totalOrders = orders.length;
  const activeOrders = orders.filter((o) => o.status === "pending" || o.status === "processing").length;
  const totalSpent = orders.reduce((s, o) => s + Number(o.cost), 0);

  const stats = [
    { label: "Total Orders", value: totalOrders.toString(), icon: ShoppingCart, change: "+12%", up: true },
    { label: "Active Orders", value: activeOrders.toString(), icon: Clock, change: activeOrders > 0 ? "In progress" : "None", up: true },
    { label: "Spent Today", value: `₦${totalSpent.toFixed(2)}`, icon: DollarSign, change: "+8%", up: true },
    { label: "Wallet Balance", value: `₦${balance.toFixed(2)}`, icon: Wallet, change: "Top up", up: false },
  ];

  return (
    <DashboardLayout title="Dashboard">
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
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
        {/* Orders Chart */}
        <Card className="dash-card lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Order Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={mockChartData}>
                  <defs>
                    <linearGradient id="colorOrders" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(225, 20%, 14%)" />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(225, 25%, 9%)",
                      border: "1px solid hsl(225, 20%, 14%)",
                      borderRadius: "8px",
                      fontSize: "12px",
                    }}
                  />
                  <Area type="monotone" dataKey="orders" stroke="hsl(45, 93%, 47%)" fill="url(#colorOrders)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* AI Insights */}
        <Card className="dash-card">
          <CardHeader className="pb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm font-semibold">AI Insights</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {aiInsights.map((insight, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                className="flex gap-2.5 p-2.5 rounded-lg bg-muted/50 border border-border"
              >
                <insight.icon className={`w-4 h-4 mt-0.5 shrink-0 ${insight.color}`} />
                <p className="text-[11px] leading-relaxed text-foreground/80">{insight.text}</p>
              </motion.div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Spend Chart */}
      <Card className="dash-card mb-6">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Daily Spend</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={mockChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(225, 20%, 14%)" />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(225, 25%, 9%)",
                    border: "1px solid hsl(225, 20%, 14%)",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="spend" fill="hsl(160, 84%, 39%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recent Orders */}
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
                    <span className="text-xs font-semibold">${Number(order.cost).toFixed(2)}</span>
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
