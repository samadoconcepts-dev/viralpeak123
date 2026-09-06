import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Pencil, Trash2, DollarSign } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";

interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  period: string;
  is_highlighted: boolean;
  badge: string | null;
  features: string[];
  cta_text: string;
  sort_order: number;
  is_active: boolean;
}

const emptyPlan: Omit<Plan, "id"> = {
  name: "",
  description: "",
  price: 0,
  period: "/mo",
  is_highlighted: false,
  badge: null,
  features: [],
  cta_text: "Get Started",
  sort_order: 0,
  is_active: true,
};

interface Tier {
  id: string;
  label: string;
  min_spend: number;
  max_spend: number | null;
  discount_percent: number;
  sort_order: number;
  is_active: boolean;
}

export default function AdminPricing() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [savingTiers, setSavingTiers] = useState(false);
  const [editing, setEditing] = useState<Partial<Plan> | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [featuresText, setFeaturesText] = useState("");
  const { toast } = useToast();

  const load = async () => {
    const [planRes, tierRes] = await Promise.all([
      supabase.from("pricing_plans").select("*").order("sort_order"),
      supabase.from("volume_discount_tiers").select("*").order("sort_order"),
    ]);
    setPlans((planRes.data as Plan[]) ?? []);
    setTiers((tierRes.data as any[] as Tier[]) ?? []);
  };

  useEffect(() => { load(); }, []);

  const updateTier = (id: string, field: keyof Tier, value: any) =>
    setTiers((prev) => prev.map((t) => (t.id === id ? { ...t, [field]: value } : t)));

  const saveTiers = async () => {
    setSavingTiers(true);
    for (const t of tiers) {
      await supabase.from("volume_discount_tiers").update({
        label: t.label,
        min_spend: t.min_spend,
        max_spend: t.max_spend,
        discount_percent: t.discount_percent,
        is_active: t.is_active,
      }).eq("id", t.id);
    }
    setSavingTiers(false);
    toast({ title: "Volume discount tiers saved" });
    load();
  };


  const openEdit = (plan: Partial<Plan>, creating: boolean) => {
    setEditing(plan);
    setIsNew(creating);
    setFeaturesText(Array.isArray(plan.features) ? (plan.features as string[]).join("\n") : "");
  };

  const save = async () => {
    if (!editing?.name) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }
    const features = featuresText.split("\n").map((f) => f.trim()).filter(Boolean);
    const payload = { ...editing, features: features as any, badge: editing.badge || null };
    if (isNew) {
      const { id, ...rest } = payload as any;
      await supabase.from("pricing_plans").insert(rest);
      toast({ title: "Plan created" });
    } else {
      const { id, ...rest } = payload as Plan;
      await supabase.from("pricing_plans").update({ ...rest, features: rest.features as any }).eq("id", id);
      toast({ title: "Plan updated" });
    }
    setEditing(null);
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("pricing_plans").delete().eq("id", id);
    toast({ title: "Plan deleted" });
    load();
  };

  return (
    <AdminLayout title="Pricing Plans" description="Manage subscription tiers">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">{plans.length} plan{plans.length !== 1 ? "s" : ""} configured</p>
          <Button className="gap-2 rounded-lg" onClick={() => openEdit({ ...emptyPlan }, true)}>
            <Plus className="w-4 h-4" /> Add Plan
          </Button>
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              Pricing Plans
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Badge</TableHead>
                  <TableHead>Features</TableHead>
                  <TableHead>Active</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No plans configured. Add your first plan.</TableCell></TableRow>
                ) : (
                  plans.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="font-semibold">₦{Number(p.price).toFixed(2)}{p.period}</TableCell>
                      <TableCell>
                        {p.badge ? <Badge variant="default" className="text-[10px]">{p.badge}</Badge> : <span className="text-muted-foreground text-xs">—</span>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{Array.isArray(p.features) ? (p.features as string[]).length : 0} features</TableCell>
                      <TableCell>
                        <Badge variant={p.is_active ? "default" : "secondary"} className="text-[10px]">{p.is_active ? "Active" : "Draft"}</Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button size="sm" variant="outline" onClick={() => openEdit({ ...p }, false)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => remove(p.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-primary" />
              Volume Discount Tiers
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Applied automatically on the server at checkout, based on each customer's completed spend in the last 30 days.
            </p>
            {tiers.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No tiers configured.</p>
            ) : (
              tiers.map((t) => (
                <div key={t.id} className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-end p-3 rounded-lg border border-border bg-muted/20">
                  <div className="space-y-1">
                    <Label className="text-[10px]">Label</Label>
                    <Input value={t.label} onChange={(e) => updateTier(t.id, "label", e.target.value)} className="text-xs h-8" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">Min spend (₦)</Label>
                    <Input type="number" value={t.min_spend} onChange={(e) => updateTier(t.id, "min_spend", Number(e.target.value))} className="text-xs h-8" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">Max spend (₦, blank = no cap)</Label>
                    <Input
                      type="number"
                      value={t.max_spend ?? ""}
                      onChange={(e) => updateTier(t.id, "max_spend", e.target.value === "" ? null : Number(e.target.value))}
                      className="text-xs h-8"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[10px]">Discount %</Label>
                    <Input type="number" value={t.discount_percent} onChange={(e) => updateTier(t.id, "discount_percent", Number(e.target.value))} className="text-xs h-8" />
                  </div>
                  <div className="flex items-center gap-2 pb-1">
                    <Switch checked={t.is_active} onCheckedChange={(v) => updateTier(t.id, "is_active", v)} />
                    <Label className="text-[10px]">Active</Label>
                  </div>
                </div>
              ))
            )}
            <Button onClick={saveTiers} disabled={savingTiers} className="rounded-lg">
              {savingTiers ? "Saving..." : "Save Tiers"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>


      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isNew ? "Add Plan" : "Edit Plan"}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Plan Name</Label>
                  <Input value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Pro" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">CTA Text</Label>
                  <Input value={editing.cta_text ?? ""} onChange={(e) => setEditing({ ...editing, cta_text: e.target.value })} placeholder="Get Started" />
                </div>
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
                  <Label className="text-xs">Period</Label>
                  <Input value={editing.period ?? "/mo"} onChange={(e) => setEditing({ ...editing, period: e.target.value })} placeholder="/mo" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Badge</Label>
                  <Input value={editing.badge ?? ""} onChange={(e) => setEditing({ ...editing, badge: e.target.value })} placeholder="Most Popular" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Features (one per line)</Label>
                <Textarea value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} rows={5} placeholder={"Everything in Starter\n10% discount\nPriority support"} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Sort Order</Label>
                  <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: parseInt(e.target.value) })} />
                </div>
                <div className="flex items-center gap-4 pt-5">
                  <div className="flex items-center gap-2">
                    <Switch checked={editing.is_highlighted ?? false} onCheckedChange={(v) => setEditing({ ...editing, is_highlighted: v })} />
                    <Label className="text-xs">Highlighted</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <Switch checked={editing.is_active ?? true} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} />
                    <Label className="text-xs">Active</Label>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <Button onClick={save} className="flex-1 rounded-lg">{isNew ? "Create Plan" : "Save Changes"}</Button>
                <Button variant="outline" onClick={() => setEditing(null)} className="rounded-lg">Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
