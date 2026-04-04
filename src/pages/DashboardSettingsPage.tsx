import { useState, useEffect } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, Bell, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function DashboardSettings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    // Load current display name from profiles table
    const load = async () => {
      const { data } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("user_id", user.id)
        .single();
      if (data?.display_name) setDisplayName(data.display_name);
      else setDisplayName(user.user_metadata?.display_name || "");
    };
    load();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;
    const trimmed = displayName.trim();
    if (!trimmed) {
      toast({ title: "Display name cannot be empty", variant: "destructive" });
      return;
    }
    // Validate format: alphanumeric, spaces, underscores, hyphens
    if (!/^[a-zA-Z0-9 _-]{2,30}$/.test(trimmed)) {
      toast({ title: "Invalid name", description: "Use 2-30 characters: letters, numbers, spaces, - or _", variant: "destructive" });
      return;
    }

    setSaving(true);

    // Check uniqueness (case-insensitive)
    const { data: existing } = await supabase
      .from("profiles")
      .select("user_id")
      .ilike("display_name", trimmed)
      .neq("user_id", user.id)
      .limit(1);

    if (existing && existing.length > 0) {
      toast({ title: "Name already taken", description: "Please choose a different display name", variant: "destructive" });
      setSaving(false);
      return;
    }

    // Update profiles table
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: trimmed })
      .eq("user_id", user.id);

    if (error) {
      toast({ title: "Failed to update", description: error.message, variant: "destructive" });
    } else {
      // Also update auth metadata
      await supabase.auth.updateUser({ data: { display_name: trimmed } });
      toast({ title: "Profile updated successfully" });
    }
    setSaving(false);
  };

  return (
    <DashboardLayout title="Settings">
      <div className="max-w-2xl space-y-6">
        <Card className="dash-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm">Profile</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-xs">Display Name</Label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your display name"
                className="mt-1"
                maxLength={30}
              />
              <p className="text-[10px] text-muted-foreground mt-1">2-30 characters: letters, numbers, spaces, - or _</p>
            </div>
            <div>
              <Label className="text-xs">Email</Label>
              <Input value={user?.email || ""} disabled className="mt-1" />
            </div>
            <Button size="sm" onClick={handleSaveProfile} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardContent>
        </Card>

        <Card className="dash-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm">Notifications</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { label: "Order updates", desc: "Get notified when order status changes" },
              { label: "Promotional emails", desc: "Receive deals and offers" },
              { label: "Security alerts", desc: "Important account activity" },
            ].map((n) => (
              <div key={n.label} className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium">{n.label}</p>
                  <p className="text-[10px] text-muted-foreground">{n.desc}</p>
                </div>
                <Switch defaultChecked />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="dash-card">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <CardTitle className="text-sm">Security</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button variant="outline" size="sm">Change Password</Button>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium">Two-factor authentication</p>
                <p className="text-[10px] text-muted-foreground">Add an extra layer of security</p>
              </div>
              <Switch />
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
