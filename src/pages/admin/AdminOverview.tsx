import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Users, ShoppingCart, DollarSign, TrendingUp, Package, ArrowRight, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatNaira } from "@/lib/utils";
import AdminLayout from "@/components/admin/AdminLayout";

interface RecentOrder {
  id: string;
  service: string;
  status: string;
  cost: number;
  created_at: string;
}

interface RecentUser {
  display_name: string | null;
  created_at: string;
}

export default function AdminOverview() {
  const [stats, setStats] = useState({ users: 0, orders: 0, revenue: 0, pending: 0, services: 0 });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [recentUsers, setRecentUsers] = useState<RecentUser[]>([]);

  useEffect(() => {
    const load = async () => {
      const [profilesRes, ordersRes, pendingRes, servicesRes, recentOrdRes, recentUsrRes] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("cost"),
        supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("services").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("id, service, status, cost, created_at").order("created_at", { ascending: false }).limit(5),
        supabase.from("profiles").select("display_name, created_at").order("created_at", { ascending: false }).limit(5),
      ]);
      const orders = ordersRes.data ?? [];
      const revenue = orders.reduce((sum, o) => sum + Number(o.cost), 0);
      setStats({
        users: profilesRes.count ?? 0,
        orders: orders.length,
        revenue,
        pending: pendingRes.count ?? 0,
        services: servicesRes.count ?? 0,
      });
      setRecentOrders((recentOrdRes.data as RecentOrder[]) ?? []);
      setRecentUsers((recentUsrRes.data as RecentUser[]) ?? []);
    };
    load();
  }, []);

  const statCards = [
    { label: "Total Users", value: stats.users.toLocaleString(), icon: Users, color: "text-cyan-400", bg: "bg-cyan-400/10", glow: "shadow-cyan-500/5" },
    { label: "Total Orders", value: stats.orders.toLocaleString(), icon: ShoppingCart, color: "text-emerald-400", bg: "bg-emerald-400/10", glow: "shadow-emerald-500/5" },
    { label: "Revenue", value: `₦${stats.revenue.toFixed(2)}`, icon: DollarSign, color: "text-amber-400", bg: "bg-amber-400/10", glow: "shadow-amber-500/5" },
    { label: "Pending Orders", value: stats.pending.toLocaleString(), icon: Clock, color: "text-orange-400", bg: "bg-orange-400/10", glow: "shadow-orange-500/5" },
    { label: "Active Services", value: stats.services.toLocaleString(), icon: Package, color: "text-violet-400", bg: "bg-violet-400/10", glow: "shadow-violet-500/5" },
    { label: "Growth", value: "+12%", icon: TrendingUp, color: "text-teal-400", bg: "bg-teal-400/10", glow: "shadow-teal-500/5" },
  ];

  const statusIcon: Record<string, React.ReactNode> = {
    completed: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />,
    pending: <Clock className="w-3.5 h-3.5 text-amber-400" />,
    processing: <AlertCircle className="w-3.5 h-3.5 text-cyan-400" />,
    cancelled: <AlertCircle className="w-3.5 h-3.5 text-red-400" />,
  };

  return (
    <AdminLayout title="Dashboard" description="Overview of your entire platform">
      <div className="space-y-6">
        {/* Stat Cards */}
        <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {statCards.map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={`admin-card border transition-colors shadow-lg ${c.glow}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className={`w-9 h-9 rounded-lg ${c.bg} flex items-center justify-center ring-1 ring-white/5`}>
                      <c.icon className={`h-4 w-4 ${c.color}`} />
                    </div>
                  </div>
                  <p className="text-2xl font-bold font-heading text-white">{c.value}</p>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">{c.label}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Recent Orders */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="admin-card border transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-sm font-semibold text-slate-200">Recent Orders</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs text-cyan-400 hover:text-cyan-300 gap-1" asChild>
                  <a href="/admin/orders">View All <ArrowRight className="w-3 h-3" /></a>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentOrders.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">No orders yet</p>
                  ) : (
                    recentOrders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {statusIcon[o.status] ?? statusIcon.pending}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-200 truncate">{o.service}</p>
                            <p className="text-[10px] text-slate-500">{new Date(o.created_at).toLocaleString()}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-white">${Number(o.cost).toFixed(2)}</p>
                          <Badge variant="outline" className="text-[9px] capitalize border-white/10 text-slate-400">{o.status}</Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recent Users */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
            <Card className="admin-card border transition-colors">
              <CardHeader className="flex flex-row items-center justify-between pb-3">
                <CardTitle className="text-sm font-semibold text-slate-200">Recent Signups</CardTitle>
                <Button variant="ghost" size="sm" className="text-xs text-cyan-400 hover:text-cyan-300 gap-1" asChild>
                  <a href="/admin/users">View All <ArrowRight className="w-3 h-3" /></a>
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {recentUsers.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">No users yet</p>
                  ) : (
                    recentUsers.map((u, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-cyan-400/10 flex items-center justify-center ring-1 ring-cyan-400/20">
                            <span className="text-xs font-bold text-cyan-400">
                              {(u.display_name ?? "?")[0].toUpperCase()}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-slate-200">{u.display_name ?? "Anonymous"}</p>
                        </div>
                        <p className="text-xs text-slate-500">{new Date(u.created_at).toLocaleDateString()}</p>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Quick Actions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="admin-card border transition-colors">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-slate-200">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Manage Users", href: "/admin/users", icon: Users, color: "text-cyan-400" },
                  { label: "View Orders", href: "/admin/orders", icon: ShoppingCart, color: "text-emerald-400" },
                  { label: "Edit Services", href: "/admin/services", icon: Package, color: "text-violet-400" },
                  { label: "Site Settings", href: "/admin/settings", icon: TrendingUp, color: "text-amber-400" },
                ].map((action) => (
                  <Button
                    key={action.label}
                    variant="outline"
                    className="h-auto py-4 flex-col gap-2 border-white/10 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/20 text-slate-300"
                    asChild
                  >
                    <a href={action.href}>
                      <action.icon className={`w-5 h-5 ${action.color}`} />
                      <span className="text-xs font-medium">{action.label}</span>
                    </a>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AdminLayout>
  );
}
