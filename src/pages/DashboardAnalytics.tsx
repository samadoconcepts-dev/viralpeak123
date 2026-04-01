import { useEffect, useState, useCallback, useMemo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart3, TrendingUp, TrendingDown, Target } from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const PLATFORM_COLORS: Record<string, string> = {
  instagram: "hsl(330, 70%, 55%)",
  tiktok: "hsl(180, 70%, 50%)",
  youtube: "hsl(0, 80%, 55%)",
  twitter: "hsl(210, 80%, 55%)",
  facebook: "hsl(220, 60%, 50%)",
  telegram: "hsl(200, 75%, 50%)",
};

export default function DashboardAnalytics() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const twoWeeksAgo = new Date();
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
    const { data } = await supabase
      .from("orders")
      .select("id, platform, quantity, cost, status, created_at")
      .eq("user_id", user.id)
      .gte("created_at", twoWeeksAgo.toISOString())
      .order("created_at", { ascending: true });
    if (data) setOrders(data);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const hasData = orders.length > 0;

  // Growth chart (orders + quantity per day)
  const growthData = useMemo(() => {
    const buckets: Record<string, { followers: number; engagement: number }> = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en", { month: "short", day: "numeric" });
      buckets[key] = { followers: 0, engagement: 0 };
    }
    for (const o of orders) {
      const key = new Date(o.created_at).toLocaleDateString("en", { month: "short", day: "numeric" });
      if (buckets[key]) {
        buckets[key].followers += Number(o.quantity);
        buckets[key].engagement += 1;
      }
    }
    return Object.entries(buckets).map(([date, v]) => ({ date, ...v }));
  }, [orders]);

  // Platform pie
  const platformData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const o of orders) {
      const p = (o.platform || "other").toLowerCase();
      counts[p] = (counts[p] || 0) + 1;
    }
    const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1;
    return Object.entries(counts)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: Math.round((value / total) * 100),
        color: PLATFORM_COLORS[name] || "hsl(0, 0%, 50%)",
      }))
      .sort((a, b) => b.value - a.value);
  }, [orders]);

  const totalGrowth = orders.reduce((s, o) => s + Number(o.quantity), 0);
  const completedOrders = orders.filter((o) => o.status === "completed").length;
  const failedOrders = orders.filter((o) => o.status === "failed" || o.status === "cancelled").length;
  const totalSpent = orders.reduce((s, o) => s + Number(o.cost), 0);
  const roi = totalSpent > 0 ? (totalGrowth / (totalSpent / 1000)).toFixed(1) : "0";

  return (
    <DashboardLayout title="Analytics">
      <div className="grid sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total Growth", value: hasData ? `+${totalGrowth.toLocaleString()}` : "0", icon: TrendingUp, color: "text-success" },
          { label: "Completed", value: completedOrders.toString(), icon: Target, color: "text-primary" },
          { label: "Failed/Cancelled", value: failedOrders.toString(), icon: TrendingDown, color: "text-warning" },
          { label: "Units per ₦1K", value: hasData ? `${roi}` : "—", icon: BarChart3, color: "text-info" },
        ].map((s) => (
          <Card key={s.label} className="dash-card">
            <CardContent className="p-4">
              <s.icon className={`w-4 h-4 ${s.color} mb-2`} />
              <p className="text-lg font-heading font-bold">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Card className="dash-card lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Growth Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              {!hasData ? (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">No data yet — place orders to see growth</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthData}>
                    <defs>
                      <linearGradient id="colorFollowers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(45, 93%, 47%)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorEngagement" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="hsl(160, 84%, 39%)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(225, 20%, 14%)" />
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "hsl(225, 25%, 9%)", border: "1px solid hsl(225, 20%, 14%)", borderRadius: "8px", fontSize: "12px" }} />
                    <Area type="monotone" dataKey="followers" name="Units" stroke="hsl(45, 93%, 47%)" fill="url(#colorFollowers)" strokeWidth={2} />
                    <Area type="monotone" dataKey="engagement" name="Orders" stroke="hsl(160, 84%, 39%)" fill="url(#colorEngagement)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="dash-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Platform Split</CardTitle>
          </CardHeader>
          <CardContent>
            {!hasData ? (
              <div className="flex items-center justify-center h-[180px] text-muted-foreground text-sm">No data yet</div>
            ) : (
              <>
                <div className="h-[180px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={platformData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} dataKey="value" paddingAngle={4}>
                        {platformData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 mt-2">
                  {platformData.map((p) => (
                    <div key={p.name} className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                        <span>{p.name}</span>
                      </div>
                      <span className="font-medium">{p.value}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
