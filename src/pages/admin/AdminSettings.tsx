import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";

interface SiteConfig {
  site_name: string;
  site_description: string;
  announcement: string;
}

export default function AdminSettings() {
  const [config, setConfig] = useState<SiteConfig>({
    site_name: "BuzzPanel",
    site_description: "",
    announcement: "",
  });
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from("site_settings").select("key, value");
      if (data) {
        const map: Record<string, any> = {};
        data.forEach((d) => (map[d.key] = (d.value as any)?.value ?? ""));
        setConfig((prev) => ({
          site_name: map.site_name || prev.site_name,
          site_description: map.site_description || prev.site_description,
          announcement: map.announcement || prev.announcement,
        }));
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
    toast({ title: "Settings saved" });
    setSaving(false);
  };

  return (
    <AdminLayout title="Site Settings">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle>Content Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="site_name">Site Name</Label>
              <Input
                id="site_name"
                value={config.site_name}
                onChange={(e) => setConfig({ ...config, site_name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="desc">Site Description</Label>
              <Textarea
                id="desc"
                value={config.site_description}
                onChange={(e) => setConfig({ ...config, site_description: e.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="announcement">Announcement Banner</Label>
              <Input
                id="announcement"
                value={config.announcement}
                onChange={(e) => setConfig({ ...config, announcement: e.target.value })}
                placeholder="Leave empty to hide banner"
              />
            </div>
            <Button onClick={save} disabled={saving} className="rounded-lg">
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </AdminLayout>
  );
}
