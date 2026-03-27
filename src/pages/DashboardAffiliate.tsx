import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Copy, TrendingUp, Share2, Wallet, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Referral {
  id: string;
  referred_user_id: string;
  commission_amount: number;
  status: string;
  created_at: string;
  order_id: string | null;
}

export default function DashboardAffiliate() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [referredCount, setReferredCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refCode = user?.id?.slice(0, 8) || "loading";
  const refLink = `${window.location.origin}/auth?ref=${refCode}`;

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Get referrals where this user is the referrer
    const { data: refs } = await (supabase as any)
      .from("referrals")
      .select("*")
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false });

    if (refs) setReferrals(refs);

    // Count unique referred users
    const { data: profiles } = await (supabase as any)
      .from("profiles")
      .select("id")
      .eq("referred_by", user.id.slice(0, 8));

    setReferredCount(profiles?.length || 0);
    setLoading(false);
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  const totalEarnings = referrals
    .filter((r) => r.status === "completed")
    .reduce((sum, r) => sum + Number(r.commission_amount), 0);

  const pendingEarnings = referrals
    .filter((r) => r.status === "pending")
    .reduce((sum, r) => sum + Number(r.commission_amount), 0);

  // Chart data: group earnings by month
  const chartData = (() => {
    const months: Record<string, number> = {};
    referrals
      .filter((r) => r.status === "completed")
      .forEach((r) => {
        const month = new Date(r.created_at).toLocaleString("default", { month: "short", year: "2-digit" });
        months[month] = (months[month] || 0) + Number(r.commission_amount);
      });
    return Object.entries(months).map(([month, amount]) => ({ month, amount }));
  })();

  const copyLink = () => {
    navigator.clipboard.writeText(refLink);
    toast({ title: "Copied!", description: "Referral link copied to clipboard" });
  };

  const shareLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Join ViralPeak",
          text: "Grow your social media presence with ViralPeak! Use my referral link:",
          url: refLink,
        });
      } catch {
        copyLink();
      }
    } else {
      copyLink();
    }
  };

  return (
    <DashboardLayout title="Affiliate">
      {/* Stats */}
      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Referred Users", value: referredCount.toString(), icon: Users, color: "text-primary" },
          { label: "Total Earnings", value: formatNaira(totalEarnings), icon: Wallet, color: "text-success" },
          { label: "Pending Earnings", value: formatNaira(pendingEarnings), icon: TrendingUp, color: "text-warning" },
          { label: "Commission Rate", value: "10%", icon: ShoppingCart, color: "text-primary" },
        ].map((s) => (
          <Card key={s.label} className="dash-card">
            <CardContent className="p-4">
              <div className={`w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3`}>
                <s.icon className={`w-4 h-4 ${s.color}`} />
              </div>
              <p className="text-xl font-heading font-bold">{s.value}</p>
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Referral Link */}
      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Your Referral Link</CardTitle></CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input value={refLink} readOnly className="text-xs font-mono" />
            <Button size="sm" variant="outline" className="gap-1.5 shrink-0" onClick={copyLink}>
              <Copy className="w-3.5 h-3.5" /> Copy
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5 shrink-0" onClick={shareLink}>
              <Share2 className="w-3.5 h-3.5" /> Share
            </Button>
          </div>
          <p className="text-[10px] text-muted-foreground mt-2">
            Share this link with friends. You earn 10% commission on every order they complete.
          </p>
        </CardContent>
      </Card>

      {/* Earnings Chart */}
      {chartData.length > 0 && (
        <Card className="dash-card mb-6">
          <CardHeader><CardTitle className="text-sm">Earnings Over Time</CardTitle></CardHeader>
          <CardContent>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="month" className="text-[10px]" tick={{ fill: "hsl(var(--muted-foreground))" }} />
                  <YAxis className="text-[10px]" tick={{ fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `₦${v}`} />
                  <Tooltip
                    formatter={(value: number) => [formatNaira(value), "Earnings"]}
                    contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: "8px" }}
                  />
                  <Bar dataKey="amount" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Referral History */}
      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Referral History</CardTitle></CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="text-center py-10">
              <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            </div>
          ) : referrals.length === 0 ? (
            <div className="text-center py-10">
              <Users className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No referrals yet</p>
              <p className="text-xs text-muted-foreground/60 mt-1">Share your link to start earning</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {referrals.slice(0, 20).map((r, i) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-3 sm:p-4 hover:bg-muted/30 transition-colors gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">
                      {r.order_id ? "Order Commission" : "Signup Referral"}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-semibold text-success">+{formatNaira(r.commission_amount)}</span>
                    <Badge
                      variant="outline"
                      className={`text-[9px] ${r.status === "completed" ? "text-success bg-success/10 border-success/20" : "text-warning bg-warning/10 border-warning/20"}`}
                    >
                      {r.status}
                    </Badge>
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
