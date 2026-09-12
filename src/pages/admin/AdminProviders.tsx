import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  Plus, Server, Wifi, WifiOff, RefreshCw, Trash2, Edit, Eye, EyeOff,
  Activity, TrendingUp, AlertTriangle, CheckCircle2, Loader2, Zap, DollarSign
} from "lucide-react";

interface Provider {
  id: string;
  name: string;
  slug: string;
  api_url: string;
  api_key_encrypted: string;
  status: string;
  priority: string;
  balance: number | null;
  currency: string;
  created_at: string;
}

interface ProviderPerf {
  provider_id: string;
  total_orders: number;
  completed_orders: number;
  failed_orders: number;
  score: number;
}

const emptyProvider = {
  name: "", slug: "", api_url: "", api_key_raw: "", status: "active", priority: "primary", currency: "USD",
};

export default function AdminProviders() {
  const { toast } = useToast();
  const [providers, setProviders] = useState<Provider[]>([]);
  const [perfMap, setPerfMap] = useState<Record<string, ProviderPerf>>({});
  const [editing, setEditing] = useState<typeof emptyProvider & { id?: string } | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [balanceLoading, setBalanceLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("smm_providers").select("*").order("created_at");
    if (data) setProviders(data as any);

    const { data: perf } = await supabase.from("provider_performance").select("*");
    const map: Record<string, ProviderPerf> = {};
    perf?.forEach((p: any) => {
      if (!map[p.provider_id]) map[p.provider_id] = p;
      else {
        map[p.provider_id].total_orders += p.total_orders;
        map[p.provider_id].completed_orders += p.completed_orders;
        map[p.provider_id].failed_orders += p.failed_orders;
        map[p.provider_id].score = Math.max(map[p.provider_id].score, p.score);
      }
    });
    setPerfMap(map);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const encryptAndSave = async () => {
    if (!editing) return;
    if (!editing.name || !editing.api_url) {
      toast({ title: "Name and API URL are required", variant: "destructive" });
      return;
    }

    let encrypted = editing.id
      ? (providers.find(p => p.id === editing.id)?.api_key_encrypted || "")
      : "";

    // If a new key was entered, encrypt it
    if (editing.api_key_raw) {
      const { data, error } = await supabase.functions.invoke("smm-order-route", {
        body: { action: "encrypt_key", raw_key: editing.api_key_raw },
      });
      if (error || data?.error) {
        toast({ title: "Encryption failed", description: data?.error || error?.message, variant: "destructive" });
        return;
      }
      encrypted = data.encrypted;
    }

    if (!encrypted) {
      toast({ title: "API key is required", variant: "destructive" });
      return;
    }

    const slug = editing.slug || editing.name.toLowerCase().replace(/\s+/g, "-");
    const payload = {
      name: editing.name,
      slug,
      api_url: editing.api_url,
      api_key_encrypted: encrypted,
      status: editing.status,
      priority: editing.priority,
      currency: editing.currency,
    };

    if (isNew) {
      const { error } = await supabase.from("smm_providers").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else if (editing.id) {
      const { error } = await supabase.from("smm_providers").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }

    toast({ title: isNew ? "Provider added!" : "Provider updated!" });
    setEditing(null);
    load();
  };

  const deleteProvider = async (id: string) => {
    if (!confirm("Delete this provider? All mappings and orders will be affected.")) return;
    await supabase.from("smm_providers").delete().eq("id", id);
    toast({ title: "Provider deleted" });
    load();
  };

  const toggleStatus = async (id: string, current: string) => {
    const newStatus = current === "active" ? "inactive" : "active";
    const { error } = await supabase.from("smm_providers").update({ status: newStatus }).eq("id", id);
    if (error) {
      toast({ title: "Could not update provider", description: error.message, variant: "destructive" });
      return;
    }

    // Report how many services customers can still buy after the change.
    const { count } = await supabase
      .from("services")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true)
      .eq("is_sellable", true);

    toast({
      title: newStatus === "active" ? "Provider switched ON" : "Provider switched OFF",
      description:
        newStatus === "active"
          ? `${count ?? 0} services are now available to customers. Existing orders are unaffected.`
          : `New orders will no longer go to this provider. ${count ?? 0} services remain available from other active providers. Existing orders keep running on it.`,
    });
    load();
  };

  const checkBalance = async (id: string) => {
    setBalanceLoading(id);
    const { data, error } = await supabase.functions.invoke("smm-order-route", {
      body: { action: "provider_balance", provider_id: id },
    });
    setBalanceLoading(null);
    if (error || data?.error) {
      toast({ title: "Balance check failed", description: data?.error || error?.message, variant: "destructive" });
    } else {
      toast({ title: `Balance: ${data.currency || "$"}${data.balance}` });
      load();
    }
  };

  const syncOrders = async () => {
    setSyncing("all");
    const { data, error } = await supabase.functions.invoke("smm-order-route", {
      body: { action: "sync_orders" },
    });
    setSyncing(null);
    if (error || data?.error) {
      toast({ title: "Sync failed", variant: "destructive" });
    } else {
      toast({ title: `Synced ${data.synced} orders, ${data.errors} errors` });
    }
  };

  const priorityColors: Record<string, string> = {
    primary: "bg-primary/15 text-primary border-primary/25",
    secondary: "bg-info/15 text-info border-info/25",
    backup: "bg-muted text-muted-foreground border-border",
  };

  return (
    <AdminLayout title="API Providers">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">{providers.length} providers</Badge>
          <Badge variant="outline" className="text-xs bg-success/15 text-success border-success/25">
            {providers.filter(p => p.status === "active").length} active
          </Badge>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={syncOrders} disabled={!!syncing} className="gap-1.5">
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} /> Sync Orders
          </Button>
          <Button size="sm" onClick={() => { setEditing({ ...emptyProvider }); setIsNew(true); }} className="gap-1.5">
            <Plus className="w-3.5 h-3.5" /> Add Provider
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : providers.length === 0 ? (
        <Card className="dash-card">
          <CardContent className="text-center py-12">
            <Server className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground mb-1">No providers configured</p>
            <p className="text-xs text-muted-foreground/60">Add your first SMM panel provider to get started.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {providers.map((p, i) => {
            const perf = perfMap[p.id];
            const completionRate = perf && perf.total_orders > 0
              ? Math.round((perf.completed_orders / perf.total_orders) * 100)
              : null;

            return (
              <motion.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="dash-card">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-4 flex-wrap">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${p.status === "active" ? "bg-success/15" : "bg-muted"}`}>
                          {p.status === "active" ? <Wifi className="w-4 h-4 text-success" /> : <WifiOff className="w-4 h-4 text-muted-foreground" />}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold truncate">{p.name}</span>
                            <Badge variant="outline" className={`text-[9px] ${priorityColors[p.priority] || ""}`}>{p.priority}</Badge>
                          </div>
                          <p className="text-[10px] text-muted-foreground truncate">{p.api_url}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 shrink-0 flex-wrap">
                        {p.balance !== null && (
                          <div className="text-right">
                            <p className="text-[10px] text-muted-foreground">Balance</p>
                            <p className="text-xs font-semibold">{p.currency} {Number(p.balance).toFixed(2)}</p>
                          </div>
                        )}

                        {perf && (
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-[10px] text-muted-foreground">Orders</p>
                              <p className="text-xs font-semibold">{perf.total_orders}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-muted-foreground">Success</p>
                              <p className={`text-xs font-semibold ${completionRate && completionRate > 80 ? "text-success" : completionRate && completionRate > 50 ? "text-warning" : "text-destructive"}`}>
                                {completionRate}%
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-muted-foreground">Score</p>
                              <p className="text-xs font-semibold">{Math.round(perf.score)}</p>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1">
                          <Switch checked={p.status === "active"} onCheckedChange={() => toggleStatus(p.id, p.status)} />
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => checkBalance(p.id)} disabled={balanceLoading === p.id}>
                            {balanceLoading === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <DollarSign className="w-3.5 h-3.5" />}
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
                            setEditing({ id: p.id, name: p.name, slug: p.slug, api_url: p.api_url, api_key_raw: "", status: p.status, priority: p.priority, currency: p.currency });
                            setIsNew(false);
                          }}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteProvider(p.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add Provider" : "Edit Provider"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Provider Name</label>
                <Input value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} placeholder="e.g. MoreThanPanel" className="text-sm" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Slug</label>
                <Input value={editing.slug} onChange={e => setEditing({ ...editing, slug: e.target.value })} placeholder="e.g. morethanpanel" className="text-sm" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">API URL</label>
                <Input value={editing.api_url} onChange={e => setEditing({ ...editing, api_url: e.target.value })} placeholder="https://morethanpanel.com/api/v2" className="text-sm" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">API Key {!isNew && "(leave blank to keep current)"}</label>
                <div className="flex gap-2">
                  <Input
                    type={showKey ? "text" : "password"}
                    value={editing.api_key_raw}
                    onChange={e => setEditing({ ...editing, api_key_raw: e.target.value })}
                    placeholder="Enter API key"
                    className="text-sm font-mono"
                  />
                  <Button size="icon" variant="outline" onClick={() => setShowKey(!showKey)}>
                    {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Priority</label>
                  <Select value={editing.priority} onValueChange={v => setEditing({ ...editing, priority: v })}>
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="primary">Primary</SelectItem>
                      <SelectItem value="secondary">Secondary</SelectItem>
                      <SelectItem value="backup">Backup</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                  <Select value={editing.status} onValueChange={v => setEditing({ ...editing, status: v })}>
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Currency</label>
                  <Select value={editing.currency} onValueChange={v => setEditing({ ...editing, currency: v })}>
                    <SelectTrigger className="text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="NGN">NGN</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={encryptAndSave}>{isNew ? "Add Provider" : "Save Changes"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
