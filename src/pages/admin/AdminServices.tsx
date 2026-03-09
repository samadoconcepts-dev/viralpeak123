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
import { Plus, Pencil, Trash2, Search, Package } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("all");
  const [editing, setEditing] = useState<Partial<Service> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    const { data } = await supabase.from("services").select("*").order("sort_order").order("created_at", { ascending: false });
    setServices((data as Service[]) ?? []);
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
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Quality</TableHead>
                    <TableHead>Active</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No services found. Add your first service.</TableCell></TableRow>
                  ) : (
                    filtered.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell className="font-medium max-w-[200px] truncate">{s.name}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize text-[10px]">{s.platform}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{s.category}</TableCell>
                        <TableCell className="font-semibold text-sm">${Number(s.price).toFixed(2)}/{s.unit}</TableCell>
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
                    ))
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
                  <Label className="text-xs">Price</Label>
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
