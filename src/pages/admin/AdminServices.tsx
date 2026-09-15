import { useEffect, useMemo, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Pencil, Trash2, Search, Package, AlertTriangle, TrendingUp, Download, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatNaira } from "@/lib/utils";
import AdminLayout from "@/components/admin/AdminLayout";

interface Service {
  id: string;
  platform: string;
  category: string;
  name: string;
  description: string;
  price: number;
  unit: string;
  min_order: number;
  max_order: number;
  speed: string;
  quality: string;
  rating: number;
  is_active: boolean;
  sort_order: number;
}

interface MappingInfo {
  provider_price: number;
  provider_name: string;
}

interface ProviderOption {
  id: string;
  name: string;
  slug: string;
}

const emptyService: Omit<Service, "id"> = {
  platform: "instagram",
  category: "Followers",
  name: "",
  description: "",
  price: 0.90,
  unit: "1K",
  min_order: 100,
  max_order: 100000,
  speed: "0-12h",
  quality: "Premium",
  rating: 4.5,
  is_active: true,
  sort_order: 0,
};

const platforms = ["instagram", "youtube", "tiktok", "facebook", "twitter", "telegram", "spotify", "apple", "reddit"];
const qualityTiers = ["Standard", "Premium", "Elite"];

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [mappings, setMappings] = useState<Record<string, MappingInfo>>({});
  const [exchangeRate, setExchangeRate] = useState(1600);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { toast } = useToast();

  // Import state
  const [providers, setProviders] = useState<ProviderOption[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [importProvider, setImportProvider] = useState("");
  const [fetchingExternal, setFetchingExternal] = useState(false);
  const [externalServices, setExternalServices] = useState<any[]>([]);
  const [selectedExternal, setSelectedExternal] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importSearch, setImportSearch] = useState("");
  const [importProgress, setImportProgress] = useState({ done: 0, total: 0 });
  const [statusFilter, setStatusFilter] = useState("all");

  // Staging / activation state
  const [stagingOpen, setStagingOpen] = useState(false);
  const [stagingProvider, setStagingProvider] = useState("");
  const [stagingRows, setStagingRows] = useState<any[]>([]);
  const [stagingLoading, setStagingLoading] = useState(false);
  const [selectedStaging, setSelectedStaging] = useState<Set<string>>(new Set());
  const [activating, setActivating] = useState(false);
  const [activateMarkup, setActivateMarkup] = useState(50);
  const [stagingSearch, setStagingSearch] = useState("");
  const [stagingOnlyPending, setStagingOnlyPending] = useState(true);

  const load = async () => {
    // Paginate services + mappings since Supabase enforces a hard 1000-row cap per request.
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

    const [svcData, mapData, { data: rateData }, { data: provData }] = await Promise.all([
      fetchAllPaged<Service>((from, to) =>
        supabase.from("services").select("*").order("sort_order").order("created_at", { ascending: false }).range(from, to)
      ),
      fetchAllPaged<any>((from, to) =>
        supabase.from("service_mappings").select("internal_service_id, provider_price, provider:smm_providers(name)").eq("is_active", true).range(from, to)
      ),
      supabase.from("site_settings").select("value").eq("key", "exchange_rate").single(),
      supabase.from("smm_providers").select("id, name, slug").eq("status", "active").order("created_at"),
    ]);
    setServices(svcData);
    setProviders((provData as ProviderOption[]) ?? []);

    if (rateData?.value) {
      setExchangeRate((rateData.value as any).usd_to_ngn || 1600);
    }

    const mapLookup: Record<string, MappingInfo> = {};
    mapData.forEach((m: any) => {
      const providerName = Array.isArray(m.provider) ? m.provider[0]?.name : m.provider?.name;
      if (!mapLookup[m.internal_service_id] || m.provider_price < mapLookup[m.internal_service_id].provider_price) {
        mapLookup[m.internal_service_id] = {
          provider_price: m.provider_price,
          provider_name: providerName || "Unknown",
        };
      }
    });
    setMappings(mapLookup);
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!editing?.name) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    if (isNew) {
      const { id, ...rest } = editing as any;
      await supabase.from("services").insert(rest);
      toast({ title: "Service created" });
    } else {
      const { id, ...rest } = editing as Service;
      await supabase.from("services").update(rest).eq("id", id);
      toast({ title: "Service updated" });
    }
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("services").delete().eq("id", id);
    toast({ title: "Service deleted" });
    load();
  };

  const toggleActive = async (id: string, current: boolean) => {
    await supabase.from("services").update({ is_active: !current }).eq("id", id);
    load();
  };

  const getProfitInfo = (service: Service) => {
    const map = mappings[service.id];
    if (!map) return null;
    const apiCostNgn = map.provider_price * exchangeRate;
    const sellingPrice = service.price;
    const profit = sellingPrice - apiCostNgn;
    const marginPercent = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;
    return { apiCostNgn, profit, marginPercent, providerName: map.provider_name };
  };

  // Import functions
  const fetchProviderServices = async () => {
    if (!importProvider) return;
    setFetchingExternal(true);
    setExternalServices([]);
    setSelectedExternal(new Set());
    const { data, error } = await supabase.functions.invoke("smm-order-route", {
      body: { action: "provider_services", provider_id: importProvider },
    });
    setFetchingExternal(false);
    if (error || data?.error) {
      toast({ title: "Failed to fetch", description: data?.error, variant: "destructive" });
    } else {
      const list = Array.isArray(data?.services) ? data.services : [];
      setExternalServices(list);
      const c = data?.counts || {};
      toast({
        title: `Fetched ${list.length} services`,
        description: `${c.new || 0} new · ${c.staging || 0} in staging · ${c.mapped || 0} mapped · ${c.active || 0} live · ${c.duplicate || 0} duplicate`,
      });
    }
  };

  const toggleSelectAll = () => {
    const visible = visibleExternal.map((s: any) => String(s.service || s.id));
    const allSelected = visible.length > 0 && visible.every((id) => selectedExternal.has(id));
    setSelectedExternal((prev) => {
      const next = new Set(prev);
      visible.forEach((id) => (allSelected ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const runImport = async () => {
    if (selectedExternal.size === 0) return;
    setImporting(true);
    const selected = externalServices.filter((s: any) => selectedExternal.has(String(s.service || s.id)));
    const chunkSize = 250;
    let staged = 0;
    let failed = false;
    setImportProgress({ done: 0, total: selected.length });

    for (let i = 0; i < selected.length; i += chunkSize) {
      const chunk = selected.slice(i, i + chunkSize);
      const { data, error } = await supabase.functions.invoke("smm-order-route", {
        body: { action: "import_services", provider_id: importProvider, services: chunk },
      });

      if (error || data?.error) {
        failed = true;
        toast({ title: "Import failed", description: data?.error || error?.message, variant: "destructive" });
        break;
      }

      staged += Number(data?.staged || 0);
      setImportProgress({ done: Math.min(i + chunk.length, selected.length), total: selected.length });
      await new Promise((r) => setTimeout(r, 0));
    }

    setImporting(false);
    setImportProgress({ done: 0, total: 0 });
    if (!failed) {
      toast({
        title: `${staged} services saved to staging`,
        description: "Nothing is on sale yet. Open Staging & Activation to approve the ones you want.",
      });
      setSelectedExternal(new Set());
      fetchProviderServices();
    }
  };

  // ---- Staging & activation ----
  const loadStaging = async (providerId: string) => {
    if (!providerId) return;
    setStagingLoading(true);
    setSelectedStaging(new Set());
    const pageAll = async (table: string, select: string) => {
      const all: any[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase
          .from(table as any)
          .select(select)
          .eq("provider_id", providerId)
          .range(from, from + 999);
        if (error) break;
        const rows = (data as any[]) || [];
        all.push(...rows);
        if (rows.length < 1000) break;
      }
      return all;
    };
    const [rows, maps] = await Promise.all([
      pageAll("provider_catalog_services", "external_service_id, name, category, rate, min_order, max_order, refill"),
      pageAll("service_mappings", "external_service_id, is_active, internal_service_id"),
    ]);
    const mapByExt = new Map(maps.map((m: any) => [String(m.external_service_id), m]));
    setStagingRows(
      rows.map((r: any) => {
        const m = mapByExt.get(String(r.external_service_id));
        return { ...r, activated: !!m, mapping_active: m?.is_active ?? false, service_id: m?.internal_service_id ?? null };
      })
    );
    setStagingLoading(false);
  };

  const activateStaged = async () => {
    if (selectedStaging.size === 0) return;
    setActivating(true);
    const ids = Array.from(selectedStaging);
    let activated = 0;
    let skipped = 0;
    for (let i = 0; i < ids.length; i += 50) {
      const chunk = ids.slice(i, i + 50);
      const { data, error } = await supabase.functions.invoke("smm-order-route", {
        body: {
          action: "activate_staged_services",
          provider_id: stagingProvider,
          external_service_ids: chunk,
          markup_percent: activateMarkup,
        },
      });
      if (error || data?.error) {
        toast({ title: "Activation failed", description: data?.error || error?.message, variant: "destructive" });
        break;
      }
      activated += Number(data?.activated || 0);
      skipped += Number(data?.skipped || 0);
      await new Promise((r) => setTimeout(r, 0));
    }
    setActivating(false);
    toast({ title: `${activated} services activated`, description: skipped ? `${skipped} skipped (already mapped or invalid limits).` : "They are now visible to customers." });
    await loadStaging(stagingProvider);
    load();
  };

  const externalCounts = useMemo(() => {
    const c: Record<string, number> = { new: 0, staging: 0, mapped: 0, active: 0, duplicate: 0 };
    externalServices.forEach((s: any) => { c[s.status] = (c[s.status] || 0) + 1; });
    return c;
  }, [externalServices]);

  const filteredExternal = useMemo(() => {
    const q = importSearch.trim().toLowerCase();
    return externalServices.filter((s: any) => {
      if (statusFilter !== "all" && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (s.name || "").toLowerCase().includes(q) ||
        String(s.service || "").includes(q) ||
        (s.category || "").toLowerCase().includes(q)
      );
    });
  }, [externalServices, importSearch, statusFilter]);

  const visibleExternal = useMemo(() => filteredExternal.slice(0, 200), [filteredExternal]);
  const allVisibleSelected = useMemo(
    () =>
      visibleExternal.length > 0 &&
      visibleExternal.every((s: any) => selectedExternal.has(String(s.service || s.id))),
    [visibleExternal, selectedExternal]
  );

  const filtered = services
    .filter((s) => platformFilter === "all" || s.platform === platformFilter)
    .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()) || s.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <AdminLayout title="Services" description="Manage your service catalog">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
          <div className="flex gap-3 flex-1 w-full sm:w-auto">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search services..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Select value={platformFilter} onValueChange={setPlatformFilter}>
              <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                {platforms.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2 rounded-lg" onClick={() => { setImportOpen(true); setExternalServices([]); setImportProvider(""); }}>
              <Download className="w-4 h-4" /> Import from Provider
            </Button>
            <Button variant="outline" className="gap-2 rounded-lg" onClick={() => { setStagingOpen(true); setStagingRows([]); setStagingProvider(""); }}>
              <Package className="w-4 h-4" /> Staging &amp; Activation
            </Button>
            <Button className="gap-2 rounded-lg" onClick={() => { setEditing({ ...emptyService }); setIsNew(true); }}>
              <Plus className="w-4 h-4" /> Add Service
            </Button>
          </div>
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Package className="w-4 h-4 text-primary" />
              Services ({filtered.length})
              <span className="text-[10px] text-muted-foreground font-normal ml-2">Rate: $1 = ₦{exchangeRate.toLocaleString()}</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                     <TableHead>ID</TableHead>
                     <TableHead>Name</TableHead>
                     <TableHead>Platform</TableHead>
                    <TableHead>Selling Price</TableHead>
                    <TableHead>API Cost</TableHead>
                    <TableHead>Profit</TableHead>
                    <TableHead>Quality</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={9} className="text-center text-muted-foreground py-8">No services found.</TableCell></TableRow>
                  ) : (
                    filtered.map((s) => {
                      const profitInfo = getProfitInfo(s);
                      const isLoss = profitInfo && profitInfo.profit <= 0;
                      const isLowMargin = profitInfo && profitInfo.marginPercent < 20 && profitInfo.marginPercent > 0;
                      return (
                         <TableRow key={s.id} className={isLoss ? "bg-destructive/5" : ""}>
                           <TableCell className="font-mono text-[10px] text-muted-foreground max-w-[80px] truncate" title={s.id}>{s.id.slice(0, 8)}</TableCell>
                           <TableCell className="font-medium max-w-[200px] truncate">
                            {s.name}
                            {isLoss && <AlertTriangle className="w-3 h-3 text-destructive inline ml-1" />}
                          </TableCell>
                          <TableCell><Badge variant="outline" className="capitalize text-[10px]">{s.platform}</Badge></TableCell>
                          <TableCell className="font-semibold text-sm">{formatNaira(s.price)}/{s.unit}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {profitInfo ? formatNaira(profitInfo.apiCostNgn) : <span className="text-[10px]">No mapping</span>}
                          </TableCell>
                          <TableCell>
                            {profitInfo ? (
                              <div className="flex items-center gap-1">
                                <span className={`text-xs font-semibold ${isLoss ? "text-destructive" : isLowMargin ? "text-warning" : "text-success"}`}>
                                  {isLoss ? "−" : "+"}{formatNaira(Math.abs(profitInfo.profit))}
                                </span>
                                <Badge variant={isLoss ? "destructive" : isLowMargin ? "secondary" : "default"} className="text-[9px]">
                                  {profitInfo.marginPercent.toFixed(0)}%
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={s.quality === "Elite" ? "default" : s.quality === "Premium" ? "secondary" : "outline"} className="text-[10px]">{s.quality}</Badge>
                          </TableCell>
                          <TableCell>
                            <Switch checked={s.is_active} onCheckedChange={() => toggleActive(s.id, s.is_active)} />
                          </TableCell>
                          <TableCell className="text-right space-x-1">
                            <Button size="sm" variant="outline" onClick={() => { setEditing({ ...s }); setIsNew(false); }}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => remove(s.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit/Create Dialog */}
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add Service" : "Edit Service"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4 mt-2">
              {!isNew && editing.id && mappings[editing.id] && (
                <div className="p-3 rounded-lg bg-muted/50 border border-border/40">
                  <div className="flex items-center gap-2 mb-1">
                    <TrendingUp className="w-3.5 h-3.5 text-primary" />
                    <span className="text-xs font-semibold">Profit Analysis</span>
                  </div>
                  {(() => {
                    const pi = getProfitInfo(editing as Service);
                    if (!pi) return null;
                    return (
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div>
                          <p className="text-muted-foreground">API Cost/1K</p>
                          <p className="font-semibold">{formatNaira(pi.apiCostNgn)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Selling/1K</p>
                          <p className="font-semibold">{formatNaira(editing.price || 0)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Margin</p>
                          <p className={`font-semibold ${pi.profit <= 0 ? "text-destructive" : "text-success"}`}>
                            {pi.marginPercent.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Platform</Label>
                  <Select value={editing.platform} onValueChange={(v) => setEditing({ ...editing, platform: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {platforms.map((p) => <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Category</Label>
                  <Input value={editing.category ?? ""} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="Followers" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Name</Label>
                <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Instagram Followers (Real)" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Description</Label>
                <Textarea value={editing.description ?? ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })} rows={2} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Selling Price (₦/1K)</Label>
                  <Input type="number" step="0.01" value={editing.price ?? 0} onChange={(e) => setEditing({ ...editing, price: parseFloat(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Unit</Label>
                  <Input value={editing.unit ?? "1K"} onChange={(e) => setEditing({ ...editing, unit: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Quality Tier</Label>
                  <Select value={editing.quality} onValueChange={(v) => setEditing({ ...editing, quality: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {qualityTiers.map((q) => <SelectItem key={q} value={q}>{q}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Min Order</Label>
                  <Input type="number" value={editing.min_order ?? 50} onChange={(e) => setEditing({ ...editing, min_order: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Max Order</Label>
                  <Input type="number" value={editing.max_order ?? 100000} onChange={(e) => setEditing({ ...editing, max_order: parseInt(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Speed</Label>
                  <Input value={editing.speed ?? ""} onChange={(e) => setEditing({ ...editing, speed: e.target.value })} placeholder="0-12h" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Rating</Label>
                  <Input type="number" step="0.1" min="1" max="5" value={editing.rating ?? 4.5} onChange={(e) => setEditing({ ...editing, rating: parseFloat(e.target.value) })} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Sort Order</Label>
                  <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: parseInt(e.target.value) })} />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={editing.is_active ?? true} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} />
                <Label className="text-xs">Active</Label>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={save} className="flex-1 rounded-lg">{isNew ? "Create Service" : "Save Changes"}</Button>
                <Button variant="outline" onClick={() => setEditing(null)} className="rounded-lg">Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Import from Provider Dialog */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Download className="w-4 h-4 text-primary" /> Import Services from Provider</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Select value={importProvider} onValueChange={(v) => { setImportProvider(v); setExternalServices([]); setSelectedExternal(new Set()); }}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select provider" /></SelectTrigger>
                <SelectContent>
                  {providers.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button onClick={fetchProviderServices} disabled={!importProvider || fetchingExternal}>
                {fetchingExternal ? <Loader2 className="w-4 h-4 animate-spin" /> : "Fetch Services"}
              </Button>
            </div>

            {externalServices.length > 0 && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { key: "all", label: `All (${externalServices.length})` },
                    { key: "new", label: `New (${externalCounts.new || 0})` },
                    { key: "staging", label: `Staging only (${externalCounts.staging || 0})` },
                    { key: "mapped", label: `Mapped, off (${externalCounts.mapped || 0})` },
                    { key: "active", label: `Live (${externalCounts.active || 0})` },
                    { key: "duplicate", label: `Duplicate (${externalCounts.duplicate || 0})` },
                  ].map((f) => (
                    <Button
                      key={f.key}
                      size="sm"
                      variant={statusFilter === f.key ? "default" : "outline"}
                      className="text-[10px] h-7 px-2"
                      onClick={() => setStatusFilter(f.key)}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input placeholder="Filter services..." value={importSearch} onChange={(e) => setImportSearch(e.target.value)} className="pl-8 text-xs h-8" />
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={toggleSelectAll} className="text-xs">
                      {allVisibleSelected ? "Deselect visible" : "Select visible"}
                    </Button>
                    <Badge variant="outline" className="text-xs">{selectedExternal.size} selected</Badge>
                  </div>
                </div>
                <div className="border rounded-lg max-h-[40vh] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10"></TableHead>
                        <TableHead className="text-xs">ID</TableHead>
                        <TableHead className="text-xs">Name</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Rate (USD)</TableHead>
                        <TableHead className="text-xs">Min/Max</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {visibleExternal.map((s: any) => {
                        const extId = String(s.service || s.id);
                        const statusLabel: Record<string, string> = {
                          new: "New",
                          staging: "In staging",
                          mapped: "Mapped (off)",
                          active: "Live",
                          duplicate: "Duplicate",
                        };
                        const statusClass: Record<string, string> = {
                          new: "bg-info/15 text-info border-info/25",
                          staging: "bg-warning/15 text-warning border-warning/25",
                          mapped: "bg-muted text-muted-foreground border-border",
                          active: "bg-success/15 text-success border-success/25",
                          duplicate: "bg-destructive/10 text-destructive border-destructive/25",
                        };
                        return (
                          <TableRow key={extId} className="cursor-pointer hover:bg-muted/30" onClick={() => {
                            const next = new Set(selectedExternal);
                            next.has(extId) ? next.delete(extId) : next.add(extId);
                            setSelectedExternal(next);
                          }}>
                            <TableCell>
                              <Checkbox checked={selectedExternal.has(extId)} />
                            </TableCell>
                            <TableCell className="text-xs font-mono">{extId}</TableCell>
                            <TableCell className="text-xs max-w-[220px] truncate" title={s.name}>{s.name}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className={`text-[9px] ${statusClass[s.status] || ""}`}>
                                {statusLabel[s.status] || s.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-xs font-mono">${Number(s.rate).toFixed(4)}</TableCell>
                            <TableCell className="text-[10px] text-muted-foreground">{s.min}–{s.max}</TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                  {filteredExternal.length > 200 && (
                    <p className="text-center text-[10px] text-muted-foreground py-2">Showing 200 of {filteredExternal.length}. Use the filter above (e.g. "saves") to narrow the list.</p>
                  )}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Importing only saves these services to staging. Nothing goes on sale until you approve it in Staging &amp; Activation.
                </p>
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)}>Close</Button>
            <Button onClick={runImport} disabled={importing || selectedExternal.size === 0}>
              {importing ? (
                <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Saving {importProgress.done}/{importProgress.total}...</>
              ) : (
                `Import ${selectedExternal.size} to staging`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Staging & Activation Dialog */}
      <Dialog open={stagingOpen} onOpenChange={setStagingOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Package className="w-4 h-4 text-primary" /> Staging &amp; Activation</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Select value={stagingProvider} onValueChange={(v) => { setStagingProvider(v); loadStaging(v); }}>
                <SelectTrigger className="flex-1"><SelectValue placeholder="Select provider" /></SelectTrigger>
                <SelectContent>
                  {providers.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Label className="text-xs whitespace-nowrap">Markup %</Label>
                <Input type="number" className="w-20 h-9" value={activateMarkup} onChange={(e) => setActivateMarkup(parseInt(e.target.value) || 50)} />
              </div>
            </div>

            {stagingLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
            ) : stagingRows.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-8">
                No staged services for this provider yet. Use Import from Provider first.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                    <Input placeholder="Filter staged services..." value={stagingSearch} onChange={(e) => setStagingSearch(e.target.value)} className="pl-8 text-xs h-8" />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <Switch checked={stagingOnlyPending} onCheckedChange={setStagingOnlyPending} />
                      <Label className="text-[10px]">Pending only</Label>
                    </div>
                    <Badge variant="outline" className="text-[10px]">{stagingRows.length} staged</Badge>
                    <Badge variant="outline" className="text-[10px] bg-success/15 text-success border-success/25">
                      {stagingRows.filter((r) => r.activated).length} activated
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">{selectedStaging.size} selected</Badge>
                  </div>
                </div>

                {(() => {
                  const q = stagingSearch.trim().toLowerCase();
                  const rows = stagingRows
                    .filter((r) => (stagingOnlyPending ? !r.activated : true))
                    .filter((r) => !q || String(r.name).toLowerCase().includes(q) || String(r.external_service_id).includes(q))
                    .slice(0, 200);
                  const selectableIds = rows.filter((r) => !r.activated).map((r) => String(r.external_service_id));
                  const allSel = selectableIds.length > 0 && selectableIds.every((id) => selectedStaging.has(id));
                  return (
                    <>
                      <div className="flex justify-end">
                        <Button size="sm" variant="outline" className="text-xs" onClick={() => {
                          const next = new Set(selectedStaging);
                          selectableIds.forEach((id) => (allSel ? next.delete(id) : next.add(id)));
                          setSelectedStaging(next);
                        }}>
                          {allSel ? "Deselect visible" : "Select visible"}
                        </Button>
                      </div>
                      <div className="border rounded-lg max-h-[40vh] overflow-y-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-10"></TableHead>
                              <TableHead className="text-xs">ID</TableHead>
                              <TableHead className="text-xs">Name</TableHead>
                              <TableHead className="text-xs">Status</TableHead>
                              <TableHead className="text-xs">Rate</TableHead>
                              <TableHead className="text-xs">Price (₦)</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {rows.map((r) => {
                              const extId = String(r.external_service_id);
                              const price = Math.max(50, Math.ceil(Number(r.rate) * exchangeRate * (1 + activateMarkup / 100)));
                              return (
                                <TableRow key={extId} className={r.activated ? "opacity-60" : "cursor-pointer hover:bg-muted/30"} onClick={() => {
                                  if (r.activated) return;
                                  const next = new Set(selectedStaging);
                                  next.has(extId) ? next.delete(extId) : next.add(extId);
                                  setSelectedStaging(next);
                                }}>
                                  <TableCell><Checkbox checked={selectedStaging.has(extId)} disabled={r.activated} /></TableCell>
                                  <TableCell className="text-xs font-mono">{extId}</TableCell>
                                  <TableCell className="text-xs max-w-[220px] truncate" title={r.name}>{r.name}</TableCell>
                                  <TableCell>
                                    <Badge variant="outline" className={`text-[9px] ${r.activated ? (r.mapping_active ? "bg-success/15 text-success border-success/25" : "bg-muted text-muted-foreground") : "bg-warning/15 text-warning border-warning/25"}`}>
                                      {r.activated ? (r.mapping_active ? "Live" : "Mapped (off)") : "Staging"}
                                    </Badge>
                                  </TableCell>
                                  <TableCell className="text-xs font-mono">${Number(r.rate).toFixed(4)}</TableCell>
                                  <TableCell className="text-xs">{r.activated ? "—" : formatNaira(price)}</TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    </>
                  );
                })()}
              </>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStagingOpen(false)}>Close</Button>
            <Button onClick={activateStaged} disabled={activating || selectedStaging.size === 0}>
              {activating ? <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Activating...</> : `Activate ${selectedStaging.size} services`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
