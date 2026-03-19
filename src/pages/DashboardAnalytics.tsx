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

const growthData = Array.from({ length: 14 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (13 - i));
  return {
    date: d.toLocaleDateString("en", { month: "short", day: "numeric" }),
    followers: Math.floor(Math.random() * 500) + 100,
    engagement: Math.floor(Math.random() * 80) + 20,
  };
});

const platformData = [
  { name: "Instagram", value: 45, color: "hsl(330, 70%, 55%)" },
  { name: "TikTok", value: 30, color: "hsl(180, 70%, 50%)" },
  { name: "YouTube", value: 15, color: "hsl(0, 80%, 55%)" },
  { name: "Twitter", value: 10, color: "hsl(210, 80%, 55%)" },
];

export default function DashboardAnalytics() {
  return (
    <DashboardLayout title="Analytics">
      <div className="grid sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: "Total Growth", value: "+2,340", icon: TrendingUp, color: "text-success" },
          { label: "Avg Engagement", value: "4.2%", icon: Target, color: "text-primary" },
          { label: "Drop Rate", value: "1.8%", icon: TrendingDown, color: "text-warning" },
          { label: "ROI", value: "3.2x", icon: BarChart3, color: "text-info" },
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
                  <YAxis tick={{ fontSize: 10, fill: "hsl(220, 9%, 46%)" }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "hsl(225, 25%, 9%)", border: "1px solid hsl(225, 20%, 14%)", borderRadius: "8px", fontSize: "12px" }} />
                  <Area type="monotone" dataKey="followers" stroke="hsl(45, 93%, 47%)" fill="url(#colorFollowers)" strokeWidth={2} />
                  <Area type="monotone" dataKey="engagement" stroke="hsl(160, 84%, 39%)" fill="url(#colorEngagement)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="dash-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Platform Split</CardTitle>
          </CardHeader>
          <CardContent>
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
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
