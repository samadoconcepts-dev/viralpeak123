import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Code, Copy, Eye, EyeOff, RefreshCw, Plus, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEffect, useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface ApiKey {
  id: string;
  api_key: string;
  name: string;
  is_active: boolean;
  rate_limit: number;
  requests_today: number;
  last_used_at: string | null;
  created_at: string;
}

export default function DashboardApi() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});
  const [newName, setNewName] = useState("Default");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("user_api_keys")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at");
    if (data) setKeys(data as any);
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const createKey = async () => {
    if (!user) return;
    setCreating(true);
    // Generate key using DB function
    const { data: keyData } = await supabase.rpc("generate_api_key" as any);
    const apiKey = keyData || `vp_${crypto.randomUUID().replace(/-/g, "")}`;

    const { error } = await supabase.from("user_api_keys").insert({
      user_id: user.id,
      api_key: apiKey,
      name: newName || "Default",
    } as any);

    setCreating(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "API key created!" });
      setNewName("Default");
      load();
    }
  };

  const deleteKey = async (id: string) => {
    if (!confirm("Delete this API key? Any integrations using it will stop working.")) return;
    await supabase.from("user_api_keys").delete().eq("id", id);
    toast({ title: "API key deleted" });
    load();
  };

  const toggleKey = async (id: string, active: boolean) => {
    await supabase.from("user_api_keys").update({ is_active: active }).eq("id", id);
    load();
  };

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/smm-public-api/v1`;

  return (
    <DashboardLayout title="API">
      {/* API Keys */}
      <Card className="dash-card mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Your API Keys</CardTitle>
            <Badge variant="outline" className="text-[10px]">{keys.length} key{keys.length !== 1 ? "s" : ""}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : (
            <div className="space-y-3">
              {keys.map(k => (
                <div key={k.id} className="p-3 rounded-lg border border-border bg-muted/20">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold">{k.name}</span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className={`text-[9px] ${k.is_active ? "bg-success/15 text-success border-success/25" : "bg-muted text-muted-foreground"}`}>
                        {k.is_active ? "Active" : "Inactive"}
                      </Badge>
                      <Switch checked={k.is_active} onCheckedChange={v => toggleKey(k.id, v)} />
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <Input
                      value={showKeys[k.id] ? k.api_key : k.api_key.slice(0, 6) + "••••••••••••••••"}
                      readOnly
                      className="text-xs font-mono h-8"
                    />
                    <Button size="icon" variant="outline" className="shrink-0 h-8 w-8" onClick={() => setShowKeys(p => ({ ...p, [k.id]: !p[k.id] }))}>
                      {showKeys[k.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </Button>
                    <Button size="icon" variant="outline" className="shrink-0 h-8 w-8" onClick={() => {
                      navigator.clipboard.writeText(k.api_key);
                      toast({ title: "Copied!" });
                    }}>
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="shrink-0 h-8 w-8 text-destructive" onClick={() => deleteKey(k.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-3 mt-2 text-[10px] text-muted-foreground">
                    <span>Rate: {k.rate_limit}/day</span>
                    <span>Today: {k.requests_today}</span>
                    {k.last_used_at && <span>Last used: {new Date(k.last_used_at).toLocaleDateString()}</span>}
                  </div>
                </div>
              ))}

              {/* Create new key */}
              <div className="flex gap-2 items-center pt-2 border-t border-border">
                <Input value={newName} onChange={e => setNewName(e.target.value)} placeholder="Key name" className="text-xs h-8 max-w-[200px]" />
                <Button size="sm" onClick={createKey} disabled={creating} className="gap-1.5 h-8">
                  {creating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Plus className="w-3 h-3" />}
                  Generate Key
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Start */}
      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Quick Start</CardTitle></CardHeader>
        <CardContent>
          <pre className="p-4 rounded-lg bg-muted/50 border border-border text-[11px] font-mono overflow-x-auto whitespace-pre-wrap">
{`# List services
curl -H "x-api-key: YOUR_API_KEY" \\
  ${baseUrl}/services

# Place order
curl -X POST -H "x-api-key: YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"service":"SERVICE_ID","link":"https://instagram.com/user","quantity":1000}' \\
  ${baseUrl}/order

# Check status
curl -H "x-api-key: YOUR_API_KEY" \\
  "${baseUrl}/status?order=ORDER_ID"

# Check balance
curl -H "x-api-key: YOUR_API_KEY" \\
  ${baseUrl}/balance`}
          </pre>
        </CardContent>
      </Card>

      {/* Endpoints */}
      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Endpoints</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { method: "GET", path: "/v1/services", desc: "List all active services" },
              { method: "POST", path: "/v1/order", desc: "Place a new order" },
              { method: "GET", path: "/v1/status?order=ID", desc: "Get order status" },
              { method: "GET", path: "/v1/balance", desc: "Check wallet balance" },
            ].map((e) => (
              <div key={e.path} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border">
                <Badge variant="outline" className={`text-[10px] font-mono ${e.method === "POST" ? "bg-primary/15 text-primary border-primary/25" : "bg-info/15 text-info border-info/25"}`}>
                  {e.method}
                </Badge>
                <code className="text-xs font-mono text-foreground/80">{e.path}</code>
                <span className="text-[10px] text-muted-foreground ml-auto hidden sm:block">{e.desc}</span>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4 text-xs" asChild>
            <a href="/api-docs">View Full Documentation</a>
          </Button>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
