import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trash2, Shield, Search, UserCheck, UserX, Wallet, Plus, Minus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatNaira } from "@/lib/utils";

interface Profile {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
}

interface UserRole {
  user_id: string;
  role: string;
}

export default function AdminUsers() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [roles, setRoles] = useState<UserRole[]>([]);
  const [rolesReady, setRolesReady] = useState(false);
  const [changingRole, setChangingRole] = useState<string | null>(null);
  const [balances, setBalances] = useState<Record<string, number>>({});
  const [orderStats, setOrderStats] = useState<Record<string, { count: number; spent: number }>>({});
  const [search, setSearch] = useState("");
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState<Profile | null>(null);
  const [adjustType, setAdjustType] = useState<"credit" | "debit">("credit");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustNote, setAdjustNote] = useState("");
  const [adjustLoading, setAdjustLoading] = useState(false);
  const { toast } = useToast();

  const load = async () => {
    const [pRes, rRes, balRes, oRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role").eq("role", "admin"),
      supabase.functions.invoke("wallet-operations", { body: { action: "admin_list_user_balances" } }),
      supabase.from("orders").select("user_id, cost"),
    ]);
    setProfiles(pRes.data ?? []);
    setRolesReady(!rRes.error);
    if (rRes.error) {
      toast({ title: "Could not load roles", description: "Refresh the page to retry.", variant: "destructive" });
    } else {
      setRoles(rRes.data);
    }
    setBalances((balRes.data as any)?.balances || {});
    const stats: Record<string, { count: number; spent: number }> = {};
    (oRes.data || []).forEach((o: any) => {
      const s = stats[o.user_id] || { count: 0, spent: 0 };
      s.count += 1;
      s.spent += Number(o.cost) || 0;
      stats[o.user_id] = s;
    });
    setOrderStats(stats);
  };

  useEffect(() => { load(); }, []);

  const toggleAdmin = async (userId: string, isCurrentlyAdmin: boolean) => {
    if (!rolesReady || changingRole) return;
    setChangingRole(userId);
    try {
      const query = supabase.from("user_roles");
      const change = isCurrentlyAdmin
        ? query.delete().eq("user_id", userId).eq("role", "admin")
        : query.insert({ user_id: userId, role: "admin" });
      const { data, error } = await change.select("user_id, role").single();
      if (error || data?.user_id !== userId || data.role !== "admin") {
        toast({
          title: "Admin role change could not be confirmed",
          description: error?.code === "42501" ? "You don't have permission to change roles." : "Check the refreshed role before retrying.",
          variant: "destructive",
        });
      } else {
        toast({ title: isCurrentlyAdmin ? "Admin role removed" : "Admin role granted" });
      }
      await load();
    } catch {
      setRolesReady(false);
      toast({ title: "Could not verify roles", description: "Refresh the page before retrying.", variant: "destructive" });
    } finally {
      setChangingRole(null);
    }
  };

  const deleteProfile = async (profile: Profile) => {
    await supabase.from("profiles").delete().eq("id", profile.id);
    toast({ title: "Profile deleted" });
    load();
  };

  const openAdjust = (profile: Profile, type: "credit" | "debit") => {
    setAdjustTarget(profile);
    setAdjustType(type);
    setAdjustAmount("");
    setAdjustNote("");
    setAdjustOpen(true);
  };

  const submitAdjust = async () => {
    if (!adjustTarget) return;
    const amt = parseFloat(adjustAmount);
    if (!amt || amt <= 0) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }
    setAdjustLoading(true);
    const { data, error } = await supabase.functions.invoke("wallet-operations", {
      body: {
        action: "admin_adjust_balance",
        user_id: adjustTarget.user_id,
        amount: amt,
        type: adjustType,
        note: adjustNote,
      },
    });
    setAdjustLoading(false);
    if (error || (data as any)?.error) {
      toast({ title: "Failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: `Balance ${adjustType === "credit" ? "credited" : "debited"}`, description: `New balance: ${formatNaira((data as any).new_balance)}` });
    setAdjustOpen(false);
    load();
  };

  const isAdmin = (userId: string) => roles.some((r) => r.user_id === userId && r.role === "admin");

  const filtered = profiles.filter((p) =>
    (p.display_name ?? "").toLowerCase().includes(search.toLowerCase()) ||
    p.user_id.toLowerCase().includes(search.toLowerCase())
  );

  const adminCount = rolesReady ? roles.length : "—";
  const totalBalance = Object.values(balances).reduce((s, b) => s + b, 0);

  return (
    <AdminLayout title="Users" description={`${profiles.length} total users · ${adminCount} admins`}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Users", value: profiles.length, icon: UserCheck, color: "text-blue-500", bg: "bg-blue-500/10" },
            { label: "Admins", value: adminCount, icon: Shield, color: "text-amber-500", bg: "bg-amber-500/10" },
            { label: "Total Wallet Balance", value: formatNaira(totalBalance, 0), icon: Wallet, color: "text-success", bg: "bg-success/10" },
          ].map((s) => (
            <Card key={s.label} className="border-border/60">
              <CardContent className="flex items-center gap-3 p-4">
                <div className={`w-9 h-9 rounded-lg ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
                <div>
                  <p className="text-xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm">All Users</CardTitle>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search by name..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="text-right">Orders</TableHead>
                    <TableHead className="text-right">Spent</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
                  ) : (
                    filtered.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-8 h-8">
                              {p.avatar_url && <AvatarImage src={p.avatar_url} />}
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                                {(p.display_name ?? "?")[0].toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium text-sm">{p.display_name || "—"}</div>
                              <div className="text-[10px] text-muted-foreground font-mono">{p.user_id.slice(0, 8)}…</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={isAdmin(p.user_id) ? "default" : "secondary"} className="text-[10px]">
                            {!rolesReady ? "Unknown" : isAdmin(p.user_id) ? "Admin" : "User"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-sm">{formatNaira(balances[p.user_id] || 0, 0)}</TableCell>
                        <TableCell className="text-right text-sm">{orderStats[p.user_id]?.count || 0}</TableCell>
                        <TableCell className="text-right text-sm text-muted-foreground">{formatNaira(orderStats[p.user_id]?.spent || 0, 0)}</TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(p.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right space-x-1">
                          <Button size="sm" variant="outline" className="gap-1 h-7 px-2" onClick={() => openAdjust(p, "credit")}>
                            <Plus className="w-3 h-3 text-success" /> Credit
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1 h-7 px-2" onClick={() => openAdjust(p, "debit")}>
                            <Minus className="w-3 h-3 text-destructive" /> Debit
                          </Button>
                          <Button size="sm" variant="outline" className="gap-1" disabled={!rolesReady || changingRole !== null} onClick={() => toggleAdmin(p.user_id, isAdmin(p.user_id))}>
                            <Shield className="w-3 h-3" />
                            {!rolesReady ? "Role unavailable" : changingRole === p.user_id ? "Saving…" : isAdmin(p.user_id) ? "Remove Admin" : "Make Admin"}
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => deleteProfile(p)}>
                            <Trash2 className="w-3 h-3" />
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

        <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{adjustType === "credit" ? "Credit Wallet" : "Debit Wallet"}</DialogTitle>
              <DialogDescription>
                {adjustTarget?.display_name || adjustTarget?.user_id} · Current balance: {formatNaira(balances[adjustTarget?.user_id || ""] || 0)}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                <Select value={adjustType} onValueChange={(v) => setAdjustType(v as "credit" | "debit")}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit">Credit (add funds)</SelectItem>
                    <SelectItem value="debit">Debit (remove funds)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Amount (₦)</label>
                <Input type="number" min="1" step="0.01" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder="0.00" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Note (optional)</label>
                <Textarea value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} placeholder="Reason for adjustment..." rows={2} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAdjustOpen(false)}>Cancel</Button>
              <Button onClick={submitAdjust} disabled={adjustLoading}>
                {adjustLoading ? "Processing..." : `Confirm ${adjustType === "credit" ? "Credit" : "Debit"}`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </motion.div>
    </AdminLayout>
  );
}
