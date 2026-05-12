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
import { Plus, Link2, Loader2, Trash2, Edit, ArrowRight, Search, Download } from "lucide-react";

interface Service {
  id: string;
  name: string;
  platform: string;
  price: number;
}

interface Provider {
  id: string;
  name: string;
  slug: string;
  status: string;
}

interface Mapping {
  id: string;
  internal_service_id: string;
  provider_id: string;
  external_service_id: string;
  provider_price: number;
  markup_percent: number;
  is_active: boolean;
  service?: Service;
  provider?: Provider;
}

export default function AdminServiceMappings() {
  const { toast } = useToast();
  const [mappings, setMappings] = useState<Mapping[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterProvider, setFilterProvider] = useState("all");
  const [editing, setEditing] = useState<Partial<Mapping> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [fetchingExternal, setFetchingExternal] = useState(false);
  const [externalServices, setExternalServices] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const fetchAllPaged = async <T,>(builder: (from: number, to: number) => any): Promise<T[]> => {
      const pageSize = 1000;
      let from = 0;
      const all: T[] = [];
      while (true) {
        const { data, error } = await builder(from, from + pageSize - 1);
        if (error) break;
        const rows = (data as T[]) || [];
        all.push(...rows);
        if (rows.length < pageSize) break;
        from += pageSize;
      }
      return all;
    };
    const [m, s, { data: p }] = await Promise.all([
      fetchAllPaged<any>((from, to) =>
        supabase.from("service_mappings").select("*").order("created_at").range(from, to)
      ),
      fetchAllPaged<any>((from, to) =>
        supabase.from("services").select("id, name, platform, price").eq("is_active", true).order("sort_order").range(from, to)
      ),
      supabase.from("smm_providers").select("id, name, slug, status").order("created_at"),
    ]);

    // Enrich mappings with service/provider data
    const svcMap = Object.fromEntries(s.map((sv: any) => [sv.id, sv]));
    const provMap = Object.fromEntries((p || []).map((pv: any) => [pv.id, pv]));
    const enriched = m.map((mp: any) => ({
      ...mp,
      service: svcMap[mp.internal_service_id],
      provider: provMap[mp.provider_id],
    }));

    setMappings(enriched);
    setServices(s as any);
    setProviders(p as any || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!editing?.internal_service_id || !editing?.provider_id || !editing?.external_service_id) {
      toast({ title: "All fields are required", variant: "destructive" });
      return;
    }

    const payload = {
      internal_service_id: editing.internal_service_id,
      provider_id: editing.provider_id,
      external_service_id: editing.external_service_id,
      provider_price: editing.provider_price || 0,
      markup_percent: editing.markup_percent || 30,
      is_active: editing.is_active !== false,
    };

    if (isNew) {
      const { error } = await supabase.from("service_mappings").insert(payload);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    } else if (editing.id) {
      const { error } = await supabase.from("service_mappings").update(payload).eq("id", editing.id);
      if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    }

    toast({ title: isNew ? "Mapping created!" : "Mapping updated!" });
    setEditing(null);
    load();
  };

  const deleteMapping = async (id: string) => {
    if (!confirm("Delete this mapping?")) return;
    await supabase.from("service_mappings").delete().eq("id", id);
    toast({ title: "Mapping deleted" });
    load();
  };

  const fetchProviderServices = async (providerId: string) => {
    setFetchingExternal(true);
    const { data, error } = await supabase.functions.invoke("smm-order-route", {
      body: { action: "provider_services", provider_id: providerId },
    });
    setFetchingExternal(false);
    if (error || data?.error) {
      toast({ title: "Failed to fetch services", description: data?.error, variant: "destructive" });
    } else {
      setExternalServices(Array.isArray(data?.services) ? data.services : []);
      toast({ title: `Fetched ${Array.isArray(data?.services) ? data.services.length : 0} services` });
    }
  };

  const filtered = mappings.filter(m => {
    if (filterProvider !== "all" && m.provider_id !== filterProvider) return false;
    if (search) {
      const q = search.toLowerCase();
      return (m.service?.name || "").toLowerCase().includes(q) ||
             (m.provider?.name || "").toLowerCase().includes(q) ||
             m.external_service_id.includes(q);
    }
    return true;
  });

  return (
    <AdminLayout title="Service Mappings">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input placeholder="Search..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 text-xs h-8" />
          </div>
          <Select value={filterProvider} onValueChange={setFilterProvider}>
            <SelectTrigger className="w-40 text-xs h-8"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Providers</SelectItem>
              {providers.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="sm" onClick={() => { setEditing({ markup_percent: 30, is_active: true }); setIsNew(true); setExternalServices([]); }} className="gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Add Mapping
        </Button>
      </div>

      <Badge variant="outline" className="mb-4 text-xs">{filtered.length} mappings</Badge>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      ) : filtered.length === 0 ? (
        <Card className="dash-card">
          <CardContent className="text-center py-12">
            <Link2 className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No service mappings found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }}>
              <Card className="dash-card">
                <CardContent className="p-3 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{m.service?.name || "Unknown Service"}</p>
                      <p className="text-[10px] text-muted-foreground">{m.service?.platform}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{m.provider?.name || "Unknown Provider"}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">ID: {m.external_service_id}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground">Cost</p>
                      <p className="text-xs font-mono">${Number(m.provider_price).toFixed(4)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground">Markup</p>
                      <p className="text-xs font-semibold text-primary">{m.markup_percent}%</p>
                    </div>
                    <Switch
                      checked={m.is_active}
                      onCheckedChange={async (v) => {
                        await supabase.from("service_mappings").update({ is_active: v }).eq("id", m.id);
                        load();
                      }}
                    />
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
                      setEditing(m);
                      setIsNew(false);
                      setExternalServices([]);
                    }}>
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => deleteMapping(m.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add Service Mapping" : "Edit Mapping"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Internal Service</label>
                <Select value={editing.internal_service_id || ""} onValueChange={v => setEditing({ ...editing, internal_service_id: v })}>
                  <SelectTrigger className="text-sm"><SelectValue placeholder="Select service" /></SelectTrigger>
                  <SelectContent>
                    {services.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.name} ({s.platform})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Provider</label>
                <div className="flex gap-2">
                  <Select value={editing.provider_id || ""} onValueChange={v => { setEditing({ ...editing, provider_id: v }); setExternalServices([]); }}>
                    <SelectTrigger className="text-sm flex-1"><SelectValue placeholder="Select provider" /></SelectTrigger>
                    <SelectContent>
                      {providers.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editing.provider_id && (
                    <Button size="sm" variant="outline" onClick={() => fetchProviderServices(editing.provider_id!)} disabled={fetchingExternal}>
                      {fetchingExternal ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                    </Button>
                  )}
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">External Service ID</label>
                {externalServices.length > 0 ? (
                  <Select value={editing.external_service_id || ""} onValueChange={v => {
                    const ext = externalServices.find((s: any) => String(s.service) === v);
                    setEditing({
                      ...editing,
                      external_service_id: v,
                      provider_price: ext?.rate ? Number(ext.rate) : editing.provider_price,
                    });
                  }}>
                    <SelectTrigger className="text-sm"><SelectValue placeholder="Pick from provider" /></SelectTrigger>
                    <SelectContent className="max-h-60">
                      {externalServices.map((s: any) => (
                        <SelectItem key={s.service} value={String(s.service)}>
                          {s.service} — {s.name} (${s.rate})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input value={editing.external_service_id || ""} onChange={e => setEditing({ ...editing, external_service_id: e.target.value })} placeholder="e.g. 1023" className="text-sm" />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Provider Price (per 1K)</label>
                  <Input type="number" step="0.001" value={editing.provider_price || 0} onChange={e => setEditing({ ...editing, provider_price: Number(e.target.value) })} className="text-sm" />
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Markup %</label>
                  <Input type="number" value={editing.markup_percent || 30} onChange={e => setEditing({ ...editing, markup_percent: Number(e.target.value) })} className="text-sm" />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={save}>{isNew ? "Create Mapping" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
