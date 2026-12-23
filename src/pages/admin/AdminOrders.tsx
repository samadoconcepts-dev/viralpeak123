import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ShoppingCart, Search, RotateCcw, Pencil, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { formatNaira } from "@/lib/utils";
import { useSearchParams } from "react-router-dom";

interface Order {
  id: string;
  user_id: string;
  service: string;
  platform: string;
  link: string;
  quantity: number;
  cost: number;
  status: string;
  created_at: string;
}

const statusStyles: Record<string, string> = {
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
  processing: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  completed: "bg-green-500/10 text-green-600 border-green-500/20",
  cancelled: "bg-red-500/10 text-red-600 border-red-500/20",
  failed: "bg-red-500/10 text-red-600 border-red-500/20",
  partial: "bg-purple-500/10 text-purple-600 border-purple-500/20",
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [profiles, setProfiles] = useState<Record<string, { name: string }>>({});
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [searchParams] = useSearchParams();
  const userIdFilter = searchParams.get("user_id") || "";
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Order | null>(null);
  const [editQty, setEditQty] = useState("");
  const [editCost, setEditCost] = useState("");
  const [editStatus, setEditStatus] = useState("pending");
  const { toast } = useToast();

  const load = async () => {
    let query = supabase.from("orders").select("*").order("created_at", { ascending: false });
    if (filter !== "all") query = query.eq("status", filter);
    if (userIdFilter) query = query.eq("user_id", userIdFilter);
    const { data } = await query;
    setOrders(data ?? []);

    const { data: profs } = await supabase.from("profiles").select("user_id, display_name");
    const map: Record<string, { name: string }> = {};
    (profs || []).forEach((p: any) => { map[p.user_id] = { name: p.display_name || p.user_id.slice(0, 8) }; });
    setProfiles(map);
  };

  useEffect(() => { load(); }, [filter, userIdFilter]);

  const saveOrder = async (order: Order, patch: Pick<Order, "status"> & Partial<Pick<Order, "quantity" | "cost">>) => {
    if (saving) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.from("orders").update(patch)
        .eq("id", order.id).eq("status", order.status)
        .select("id, status").maybeSingle();
      if (error || !data || data.status !== patch.status) {
        toast({
          title: "Could not confirm order update",
          description: error?.message ?? "The order may have changed. Check its latest status before retrying.",
          variant: "destructive",
        });
      } else {
        toast({ title: `Order updated to ${data.status}` });
        setEditOpen(false);
      }
      await load();
    } finally {
      setSaving(false);
    }
  };

  const refundOrder = async (order: Order) => {
    if (!confirm(`Refund ${formatNaira(order.cost)} to user and cancel this order?`)) return;
    const { data, error } = await supabase.functions.invoke("wallet-operations", {
      body: { action: "admin_refund_order", order_id: order.id },
    });
    if (error || (data as any)?.error) {
      toast({ title: "Refund failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "Order refunded", description: `${formatNaira(order.cost)} returned to user wallet.` });
    load();
  };

  const openEdit = (order: Order) => {
    setEditTarget(order);
    setEditQty(String(order.quantity));
    setEditCost(String(order.cost));
    setEditStatus(order.status);
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editTarget) return;
    const qty = parseInt(editQty, 10);
    const cost = parseFloat(editCost);
    if (!qty || qty < 1 || isNaN(cost) || cost < 0) {
      toast({ title: "Invalid values", variant: "destructive" });
      return;
    }
    await saveOrder(editTarget, {
      status: editStatus,
      ...(qty !== editTarget.quantity ? { quantity: qty } : {}),
      ...(cost !== Number(editTarget.cost) ? { cost } : {}),
    });
  };

  const filtered = orders.filter((o) =>
    o.service.toLowerCase().includes(search.toLowerCase()) ||
    o.platform.toLowerCase().includes(search.toLowerCase()) ||
    o.id.toLowerCase().includes(search.toLowerCase()) ||
    (profiles[o.user_id]?.name || "").toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = orders.reduce((s, o) => s + Number(o.cost), 0);

  return (
    <AdminLayout title="Orders" description={`${orders.length} orders · ${formatNaira(totalRevenue)} revenue${userIdFilter ? ` · filtered by user` : ""}`}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {/* Stat pills */}
        <div className="flex flex-wrap gap-3">
          {["all", "pending", "processing", "completed", "partial", "cancelled", "failed"].map((s) => {
            const count = s === "all" ? orders.length : orders.filter((o) => o.status === s).length;
            return (
              <button
                key={s}
                onClick={() => setFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all capitalize ${
                  filter === s
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border/60 hover:border-primary/30"
                }`}
              >
                {s === "all" ? "All" : s} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by service, user, link..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-primary" />
              Orders ({filtered.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Link</TableHead>
                    <TableHead>Qty</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center text-muted-foreground py-8">No orders found</TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((o) => (
                      <TableRow key={o.id}>
                        <TableCell className="text-xs">
                          <div className="font-medium">{profiles[o.user_id]?.name || "—"}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">{o.user_id.slice(0, 8)}…</div>
                        </TableCell>
                        <TableCell className="font-medium text-sm max-w-[150px] truncate">{o.service}</TableCell>
                        <TableCell><Badge variant="outline" className="capitalize text-[10px]">{o.platform}</Badge></TableCell>
                        <TableCell className="max-w-[120px] truncate text-xs text-muted-foreground">
                          <a href={o.link} target="_blank" rel="noopener noreferrer" className="hover:text-primary inline-flex items-center gap-1">
                            {o.link} <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </TableCell>
                        <TableCell className="text-sm">{o.quantity.toLocaleString()}</TableCell>
                        <TableCell className="font-semibold text-sm">{formatNaira(o.cost)}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] capitalize ${statusStyles[o.status] ?? ""}`}>
                            {o.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(o.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Select disabled={saving} value={o.status} onValueChange={(status) => saveOrder(o, { status })}>
                              <SelectTrigger className="w-28 h-7 text-[10px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="processing">Processing</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="partial">Partial</SelectItem>
                                <SelectItem value="cancelled">Cancelled</SelectItem>
                                <SelectItem value="failed">Failed</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => openEdit(o)} title="Edit">
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => refundOrder(o)} title="Refund">
                              <RotateCcw className="w-3 h-3 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={editOpen} onOpenChange={setEditOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Order</DialogTitle>
              <DialogDescription>{editTarget?.service}</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Quantity</label>
                <Input type="number" min="1" value={editQty} onChange={(e) => setEditQty(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Cost (₦)</label>
                <Input type="number" min="0" step="0.01" value={editCost} onChange={(e) => setEditCost(e.target.value)} />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Status</label>
                <Select value={editStatus} onValueChange={setEditStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="failed">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button disabled={saving} onClick={saveEdit}>Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </AdminLayout>
  );
}
