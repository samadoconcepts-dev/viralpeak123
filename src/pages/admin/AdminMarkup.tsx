import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { DollarSign, Save, Loader2, Percent } from "lucide-react";

interface MarkupSetting {
  id: string;
  scope: string;
  service_id: string | null;
  markup_percent: number;
  min_price: number;
  max_price: number | null;
  is_active: boolean;
}

export default function AdminMarkup() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<MarkupSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("markup_settings").select("*").order("scope").order("created_at");
    if (data) setSettings(data as any);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateSetting = (id: string, field: string, value: any) => {
    setSettings(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const saveAll = async () => {
    setSaving(true);
    for (const s of settings) {
      await supabase.from("markup_settings").update({
        markup_percent: s.markup_percent,
        min_price: s.min_price,
        max_price: s.max_price,
        is_active: s.is_active,
      }).eq("id", s.id);
    }
    setSaving(false);
    toast({ title: "Markup settings saved!" });
  };

  const globalSetting = settings.find(s => s.scope === "global");

  return (
    <AdminLayout title="Markup & Pricing">
      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-6">
          {/* Global Markup */}
          {globalSetting && (
            <Card className="dash-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Percent className="w-4 h-4 text-primary" /> Global Markup
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Markup Percentage</label>
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        value={globalSetting.markup_percent}
                        onChange={e => updateSetting(globalSetting.id, "markup_percent", Number(e.target.value))}
                        className="text-sm"
                      />
                      <span className="text-sm text-muted-foreground">%</span>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground mb-1 block">Min Price (₦)</label>
                    <Input
                      type="number"
                      value={globalSetting.min_price}
                      onChange={e => updateSetting(globalSetting.id, "min_price", Number(e.target.value))}
                      className="text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={globalSetting.is_active}
                        onCheckedChange={v => updateSetting(globalSetting.id, "is_active", v)}
                      />
                      <span className="text-xs text-muted-foreground">Active</span>
                    </div>
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground mt-3">
                  Global markup is applied to all services unless overridden by a per-service markup.
                  Provider cost × (1 + markup%) = final user price.
                </p>
              </CardContent>
            </Card>
          )}

          {/* Per-service markups */}
          {settings.filter(s => s.scope !== "global").length > 0 && (
            <Card className="dash-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Per-Service Overrides</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {settings.filter(s => s.scope !== "global").map((s, i) => (
                    <motion.div key={s.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                      className="flex items-center gap-3 p-3 rounded-lg border border-border bg-muted/20"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium">Service: {s.service_id?.slice(0, 8) || "—"}</p>
                      </div>
                      <Input type="number" value={s.markup_percent} onChange={e => updateSetting(s.id, "markup_percent", Number(e.target.value))} className="w-20 text-xs" />
                      <span className="text-xs text-muted-foreground">%</span>
                      <Switch checked={s.is_active} onCheckedChange={v => updateSetting(s.id, "is_active", v)} />
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Button onClick={saveAll} disabled={saving} className="gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save All Settings
          </Button>
        </div>
      )}
    </AdminLayout>
  );
}
