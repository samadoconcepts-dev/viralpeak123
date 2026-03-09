import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";

export default function AdminAnalytics() {
  const [ordersByDay, setOrdersByDay] = useState<{ date: string; count: number; revenue: number }[]>([]);
  const [usersByDay, setUsersByDay] = useState<{ date: string; count: number }[]>([]);

  useEffect(() => {
    const load = async () => {
      const [ordersRes, profilesRes] = await Promise.all([
        supabase.from("orders").select("created_at, cost"),
        supabase.from("profiles").select("created_at"),
      ]);

      // Group orders by day
      const oMap = new Map<string, { count: number; revenue: number }>();
      (ordersRes.data ?? []).forEach((o) => {
        const day = new Date(o.created_at).toLocaleDateString();
        const prev = oMap.get(day) ?? { count: 0, revenue: 0 };
        oMap.set(day, { count: prev.count + 1, revenue: prev.revenue + Number(o.cost) });
      });
      setOrdersByDay(
        Array.from(oMap.entries())
          .map(([date, v]) => ({ date, ...v }))
          .slice(-14)
      );

      // Group users by day
      const uMap = new Map<string, number>();
      (profilesRes.data ?? []).forEach((p) => {
        const day = new Date(p.created_at).toLocaleDateString();
        uMap.set(day, (uMap.get(day) ?? 0) + 1);
      });
      setUsersByDay(
        Array.from(uMap.entries())
          .map(([date, count]) => ({ date, count }))
          .slice(-14)
      );
    };
    load();
  }, []);

  return (
    <AdminLayout title="Analytics">
      <div className="grid gap-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Orders & Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={ordersByDay}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Orders" />
                  <Bar dataKey="revenue" fill="hsl(var(--primary) / 0.4)" radius={[4, 4, 0, 0]} name="Revenue ($)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">User Signups</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={usersByDay}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="date" className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis className="text-xs" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} name="Signups" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AdminLayout>
  );
}
