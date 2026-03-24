import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Copy, DollarSign, TrendingUp, Share2, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";

export default function DashboardAffiliate() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [referralCount, setReferralCount] = useState(0);
  const [earnings, setEarnings] = useState(0);

  // Generate a unique referral code from user ID
  const refCode = user?.id?.slice(0, 8) || "loading";
  const refLink = `${window.location.origin}/auth?ref=${refCode}`;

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
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        {[
          { label: "Referrals", value: referralCount.toString(), icon: Users },
          { label: "Earnings", value: formatNaira(earnings), icon: DollarSign },
          { label: "Commission Rate", value: "10%", icon: TrendingUp },
        ].map((s) => (
          <Card key={s.label} className="dash-card">
            <CardContent className="p-4">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center mb-3">
                <s.icon className="w-4 h-4 text-primary" />
              </div>
              <p className="text-xl font-heading font-bold">{s.value}</p>
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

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
            Share this link with friends. You earn 10% commission on their first deposit.
          </p>
        </CardContent>
      </Card>

      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Commission Structure</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { tier: "Tier 1", rate: "10%", desc: "Direct referrals" },
              { tier: "Tier 2", rate: "5%", desc: "Referrals of referrals" },
              { tier: "Tier 3", rate: "2%", desc: "Third-level referrals" },
            ].map((t) => (
              <div key={t.tier} className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
                <div>
                  <p className="text-xs font-medium">{t.tier}</p>
                  <p className="text-[10px] text-muted-foreground">{t.desc}</p>
                </div>
                <span className="text-sm font-bold text-primary">{t.rate}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
