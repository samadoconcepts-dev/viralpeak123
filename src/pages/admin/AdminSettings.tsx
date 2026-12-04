import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Settings, Globe, Bell, Palette, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";

interface SiteConfig {
  site_name: string;
  site_description: string;
  announcement: string;
  hero_title: string;
  hero_subtitle: string;
  hero_badge: string;
  footer_text: string;
  stats_orders: string;
  stats_delivery: string;
  contact_email: string;
  meta_title: string;
  meta_description: string;
}

interface ExchangeRateConfig {
  usd_to_ngn: number;
  updated_at?: string;
}

const defaultConfig: SiteConfig = {
  site_name: "ViralPeak",
  site_description: "",
  announcement: "",
  hero_title: "Elevate Your Digital Presence With Confidence",
  hero_subtitle: "Empowering creators, brands, and resellers to amplify engagement instantly.",
  hero_badge: "Supercharge Your Socials",
  footer_text: `© ${new Date().getFullYear()} ViralPeak. All rights reserved.`,
  stats_orders: "72M+",
  stats_delivery: "0.12s",
  contact_email: "",
  meta_title: "ViralPeak - Social Media Growth Platform",
  meta_description: "Grow your social media presence with ViralPeak.",
};

export default function AdminSettings() {
  const [config, setConfig] = useState<SiteConfig>({ ...defaultConfig });
  const [exchangeRate, setExchangeRate] = useState<ExchangeRateConfig>({ usd_to_ngn: 1600 });
  const [saving, setSaving] = useState(false);
  const [savingRate, setSavingRate] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      const [{ data }, { data: rateData }] = await Promise.all([
        supabase.from("site_settings").select("key, value"),
        supabase.from("site_settings").select("value, updated_at").eq("key", "exchange_rate").single(),
      ]);
      if (data) {
        const map: Record<string, string> = {};
        data.forEach((d) => (map[d.key] = (d.value as any)?.value ?? ""));
        setConfig((prev) => {
          const updated = { ...prev };
          for (const key of Object.keys(prev) as (keyof SiteConfig)[]) {
            if (map[key]) updated[key] = map[key];
          }
          return updated;
        });
      }
      if (rateData?.value) {
        setExchangeRate({
          usd_to_ngn: (rateData.value as any).usd_to_ngn || 1600,
          updated_at: rateData.updated_at,
        });
      }
    };
    load();
  }, []);

  const save = async () => {
    setSaving(true);
    for (const [key, val] of Object.entries(config)) {
      await supabase.from("site_settings").upsert(
        { key, value: { value: val } as any },
        { onConflict: "key" }
      );
    }
    toast({ title: "Settings saved successfully" });
    setSaving(false);
  };

  const saveExchangeRate = async () => {
    setSavingRate(true);
    await supabase.from("site_settings").upsert(
      { key: "exchange_rate", value: { usd_to_ngn: exchangeRate.usd_to_ngn } as any, is_public: false },
      { onConflict: "key" }
    );
    setExchangeRate(prev => ({ ...prev, updated_at: new Date().toISOString() }));
    toast({ title: "Exchange rate updated!" });
    setSavingRate(false);
  };

  const field = (key: keyof SiteConfig, label: string, multiline = false) => (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium">{label}</Label>
      {multiline ? (
        <Textarea
          value={config[key]}
          onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
          rows={3}
        />
      ) : (
        <Input
          value={config[key]}
          onChange={(e) => setConfig({ ...config, [key]: e.target.value })}
        />
      )}
    </div>
  );

  return (
    <AdminLayout title="Site Settings" description="Configure your entire website">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl space-y-6">
        {/* General */}
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2"><Globe className="w-4 h-4 text-primary" /> General</CardTitle>
            <CardDescription className="text-xs">Basic site identity and branding</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {field("site_name", "Site Name")}
            {field("site_description", "Site Description", true)}
            {field("contact_email", "Contact Email")}
            {field("footer_text", "Footer Copyright Text")}
          </CardContent>
        </Card>

        {/* Exchange Rate */}
        <Card className="border-border/60 border-primary/20">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2"><DollarSign className="w-4 h-4 text-primary" /> Exchange Rate</CardTitle>
            <CardDescription className="text-xs">
              USD → NGN conversion rate used across all pricing calculations.
              {exchangeRate.updated_at && (
                <span className="ml-1 text-muted-foreground/60">
                  Last updated: {new Date(exchangeRate.updated_at).toLocaleString()}
                </span>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex-1 space-y-1.5">
                <Label className="text-xs font-medium">$1 USD = ₦</Label>
                <Input
                  type="number"
                  step="1"
                  value={exchangeRate.usd_to_ngn}
                  onChange={(e) => setExchangeRate(prev => ({ ...prev, usd_to_ngn: Number(e.target.value) }))}
                  className="text-lg font-semibold"
                />
              </div>
              <Button onClick={saveExchangeRate} disabled={savingRate} className="mt-6">
                {savingRate ? "Saving..." : "Update Rate"}
              </Button>
            </div>
            <p className="text-[10px] text-muted-foreground">This rate is applied instantly to all service pricing and profit calculations.</p>
          </CardContent>
        </Card>
        {/* Announcement */}
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2"><Bell className="w-4 h-4 text-primary" /> Announcement Banner</CardTitle>
            <CardDescription className="text-xs">Show a banner at the top of your site. Leave empty to hide.</CardDescription>
          </CardHeader>
          <CardContent>
            {field("announcement", "Banner Message")}
          </CardContent>
        </Card>

        {/* Hero Section */}
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2"><Palette className="w-4 h-4 text-primary" /> Hero Section</CardTitle>
            <CardDescription className="text-xs">Customize the homepage hero area</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {field("hero_badge", "Badge Text")}
            {field("hero_title", "Main Heading")}
            {field("hero_subtitle", "Subtitle", true)}
            <Separator />
            <div className="grid grid-cols-2 gap-3">
              {field("stats_orders", "Orders Stat")}
              {field("stats_delivery", "Delivery Speed Stat")}
            </div>
          </CardContent>
        </Card>

        {/* SEO */}
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2"><Settings className="w-4 h-4 text-primary" /> SEO</CardTitle>
            <CardDescription className="text-xs">Meta tags for search engine optimization</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {field("meta_title", "Meta Title")}
            {field("meta_description", "Meta Description", true)}
          </CardContent>
        </Card>

        <div className="flex gap-3 sticky bottom-4 z-10">
          <Button onClick={save} disabled={saving} className="rounded-lg shadow-professional px-8">
            {saving ? "Saving..." : "Save All Settings"}
          </Button>
        </div>
      </motion.div>
    </AdminLayout>
  );
}
