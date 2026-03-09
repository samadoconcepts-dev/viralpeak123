import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";

const COLORS = ["hsl(var(--primary))", "hsl(var(--destructive))", "hsl(38 92% 50%)", "hsl(160 84% 39%)"];

export default function AdminAnalytics() {
  const [ordersByDay, setOrdersByDay] = useState<{ date: string; count: number; revenue: number }[]>([]);
  const [usersByDay, setUsersByDay] = useState<{ date: string; count: number }[]>([]);
  const [statusBreakdown, setStatusBreakdown] = useState<{ name: string; value: number }[]>([]);
  const [platformBreakdown, setPlatformBreakdown] = useState<{ name: string; value: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      const [ordersRes, profilesRes] = await Promise.all([
        supabase.from("orders").select("created_at, cost, status, platform"),
        supabase.from("profiles").select("created_at"),
      ]);

      const orders = ordersRes.data ?? [];
      const profiles = profilesRes.data ?? [];

      // Orders by day
      const oMap = new Map<string, { count: number; revenue: number }>();
      orders.forEach((o) => {
        const day = new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const prev = oMap.get(day) ?? { count: 0, revenue: 0 };
        oMap.set(day, { count: prev.count + 1, revenue: prev.revenue + Number(o.cost) });
      });
      setOrdersByDay(Array.from(oMap.entries()).map(([date, v]) => ({ date, ...v })).slice(-14));

      // Users by day
      const uMap = new Map<string, number>();
      profiles.forEach((p) => {
        const day = new Date(p.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        uMap.set(day, (uMap.get(day) ?? 0) + 1);
      });
      setUsersByDay(Array.from(uMap.entries()).map(([date, count]) => ({ date, count })).slice(-14));

      // Status breakdown
      const sMap = new Map<string, number>();
      orders.forEach((o) => sMap.set(o.status, (sMap.get(o.status) ?? 0) + 1));
      setStatusBreakdown(Array.from(sMap.entries()).map(([name, value]) => ({ name, value })));

      // Platform breakdown
      const pMap = new Map<string, number>();
      orders.forEach((o) => pMap.set(o.platform, (pMap.get(o.platform) ?? 0) + 1));
      setPlatformBreakdown(Array.from(pMap.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value));
    };
    load();
  }, []);

  const tooltipStyle = { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: 12 };

  return (
    <AdminLayout title="Analytics" description="Platform performance insights">
      <div className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-sm">Orders & Revenue (Last 14 Days)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={ordersByDay}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Orders" />
                    <Bar dataKey="revenue" fill="hsl(var(--primary) / 0.35)" radius={[4, 4, 0, 0]} name="Revenue ($)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-sm">User Signups (Last 14 Days)</CardTitle></CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={usersByDay}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="date" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} name="Signups" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-sm">Order Status Distribution</CardTitle></CardHeader>
              <CardContent>
                {statusBreakdown.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No order data yet</p>
                ) : (
                  <div className="flex items-center gap-6">
                    <ResponsiveContainer width="50%" height={200}>
                      <PieChart>
                        <Pie data={statusBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" stroke="none">
                          {statusBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip contentStyle={tooltipStyle} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="space-y-2 flex-1">
                      {statusBreakdown.map((s, i) => (
                        <div key={s.name} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                            <span className="capitalize text-muted-foreground">{s.name}</span>
                          </div>
                          <span className="font-semibold">{s.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-border/60">
              <CardHeader><CardTitle className="text-sm">Orders by Platform</CardTitle></CardHeader>
              <CardContent>
                {platformBreakdown.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-12">No order data yet</p>
                ) : (
                  <div className="space-y-3">
                    {platformBreakdown.map((p) => {
                      const max = Math.max(...platformBreakdown.map((x) => x.value));
                      const pct = max > 0 ? (p.value / max) * 100 : 0;
                      return (
                        <div key={p.name} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="capitalize font-medium">{p.name}</span>
                            <span className="text-muted-foreground">{p.value} orders</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </AdminLayout>
  );
}
