import { useEffect, useState } from "react";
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, Search, Package, AlertTriangle, TrendingUp } from "lucide-react";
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

const platforms = ["instagram", "youtube", "tiktok", "facebook", "twitter", "telegram"];

export default function AdminServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [mappings, setMappings] = useState<Record<string, MappingInfo>>({});
  const [exchangeRate, setExchangeRate] = useState(1600);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    const [{ data: svcData }, { data: mapData }, { data: rateData }] = await Promise.all([
      supabase.from("services").select("*").order("sort_order").order("created_at", { ascending: false }),
      supabase.from("service_mappings").select("internal_service_id, provider_price, provider:smm_providers(name)").eq("is_active", true),
      supabase.from("site_settings").select("value").eq("key", "exchange_rate").single(),
    ]);
    setServices((svcData as Service[]) ?? []);

    if (rateData?.value) {
      setExchangeRate((rateData.value as any).usd_to_ngn || 1600);
    }

    const mapLookup: Record<string, MappingInfo> = {};
    (mapData || []).forEach((m: any) => {
      const providerName = Array.isArray(m.provider) ? m.provider[0]?.name : m.provider?.name;
      // Keep cheapest mapping per service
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
    const apiCostNgn = map.provider_price * exchangeRate; // cost per 1K in NGN
    const sellingPrice = service.price; // per 1K in NGN
    const profit = sellingPrice - apiCostNgn;
    const marginPercent = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;
    return { apiCostNgn, profit, marginPercent, providerName: map.provider_name };
  };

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
          <Button className="gap-2 rounded-lg" onClick={() => { setEditing({ ...emptyService }); setIsNew(true); }}>
            <Plus className="w-4 h-4" /> Add Service
          </Button>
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
                    <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No services found.</TableCell></TableRow>
                  ) : (
                    filtered.map((s) => {
                      const profitInfo = getProfitInfo(s);
                      const isLoss = profitInfo && profitInfo.profit <= 0;
                      const isLowMargin = profitInfo && profitInfo.marginPercent < 20 && profitInfo.marginPercent > 0;
                      return (
                        <TableRow key={s.id} className={isLoss ? "bg-destructive/5" : ""}>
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
                            <Badge variant={s.quality === "Premium" ? "default" : "secondary"} className="text-[10px]">{s.quality}</Badge>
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
              {/* Show profit info when editing */}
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
                  <Label className="text-xs">Quality</Label>
                  <Select value={editing.quality} onValueChange={(v) => setEditing({ ...editing, quality: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Premium">Premium</SelectItem>
                      <SelectItem value="Standard">Standard</SelectItem>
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
    </AdminLayout>
  );
}
