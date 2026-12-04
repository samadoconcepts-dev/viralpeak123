import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { LifeBuoy, Loader2, Mail, RefreshCw, Search } from "lucide-react";
import type { Database } from "@/integrations/supabase/types";

interface Ticket {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  admin_notes: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

const STATUSES = [
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "closed", label: "Closed" },
];

const statusVariant = (status: string): "default" | "secondary" | "outline" | "destructive" => {
  if (status === "open") return "destructive";
  if (status === "in_progress") return "default";
  if (status === "resolved") return "secondary";
  return "outline";
};

const statusLabel = (s: string) => STATUSES.find((x) => x.value === s)?.label ?? s;

export default function AdminSupport() {
  const { toast } = useToast();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Ticket | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("contact_inquiries")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) toast({ title: "Could not load tickets", description: error.message, variant: "destructive" });
    setTickets((data as Ticket[] | null) ?? []);
    setLoading(false);
  }, [toast]);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (ticket: Ticket, status: string) => {
    const patch: Database["public"]["Tables"]["contact_inquiries"]["Update"] = { status };
    if (status !== "open" && !ticket.responded_at) patch.responded_at = new Date().toISOString();
    const { error } = await supabase.from("contact_inquiries").update(patch).eq("id", ticket.id);
    if (error) {
      toast({ title: "Could not update ticket", description: error.message, variant: "destructive" });
      return;
    }
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, ...patch, status } as Ticket : t)));
    setSelected((prev) => (prev && prev.id === ticket.id ? { ...prev, ...patch, status } as Ticket : prev));
    toast({ title: `Marked ${statusLabel(status).toLowerCase()}` });
  };

  const saveNotes = async () => {
    if (!selected) return;
    setSaving(true);
    const { error } = await supabase.from("contact_inquiries").update({ admin_notes: notes }).eq("id", selected.id);
    setSaving(false);
    if (error) {
      toast({ title: "Could not save notes", description: error.message, variant: "destructive" });
      return;
    }
    setTickets((prev) => prev.map((t) => (t.id === selected.id ? { ...t, admin_notes: notes } : t)));
    toast({ title: "Notes saved" });
  };

  const q = search.trim().toLowerCase();
  const visible = tickets.filter((t) => {
    if (filter !== "all" && t.status !== filter) return false;
    if (!q) return true;
    return [t.name, t.email, t.subject, t.message].some((f) => f?.toLowerCase().includes(q));
  });

  const counts = STATUSES.map((s) => ({ ...s, count: tickets.filter((t) => t.status === s.value).length }));

  return (
    <AdminLayout title="Support Inbox" description="Customer messages from the contact form">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {counts.map((s) => (
            <Card key={s.value} className="border-border/60">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="font-heading text-2xl font-bold text-foreground">{s.count}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-border/60">
          <CardHeader className="pb-2 flex-row items-center justify-between gap-3 flex-wrap">
            <CardTitle className="text-sm flex items-center gap-2">
              <LifeBuoy className="w-4 h-4 text-primary" /> Tickets
            </CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search name, email, subject"
                  className="h-9 pl-8 text-xs w-56"
                />
              </div>
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="h-9 w-36 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-9 gap-1.5" onClick={load}>
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>From</TableHead>
                      <TableHead>Subject</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center text-muted-foreground py-10 text-sm">
                          No tickets found.
                        </TableCell>
                      </TableRow>
                    ) : visible.map((t) => (
                      <TableRow key={t.id} className="cursor-pointer" onClick={() => { setSelected(t); setNotes(t.admin_notes ?? ""); }}>
                        <TableCell className="max-w-[200px]">
                          <p className="font-medium text-xs truncate">{t.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{t.email}</p>
                        </TableCell>
                        <TableCell className="max-w-[260px]">
                          <p className="text-xs truncate">{t.subject}</p>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(t.created_at).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant(t.status)} className="text-[10px]">{statusLabel(t.status)}</Badge>
                        </TableCell>
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <Select value={t.status} onValueChange={(v) => setStatus(t, v)}>
                            <SelectTrigger className="h-8 w-36 text-xs ml-auto"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              {STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                            </SelectContent>
                          </Select>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">{selected?.subject}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="text-xs text-muted-foreground space-y-1">
                <p><span className="font-medium text-foreground">{selected.name}</span> &lt;{selected.email}&gt;</p>
                <p>{new Date(selected.created_at).toLocaleString()}</p>
                <p>Reference: VP-{selected.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-3 text-sm whitespace-pre-wrap">
                {selected.message}
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Internal notes (not visible to the customer)</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
                <Button size="sm" onClick={saveNotes} disabled={saving} className="rounded-lg">
                  {saving ? "Saving..." : "Save notes"}
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <Button
                    key={s.value}
                    size="sm"
                    variant={selected.status === s.value ? "default" : "outline"}
                    onClick={() => setStatus(selected, s.value)}
                    className="rounded-lg text-xs"
                  >
                    {s.label}
                  </Button>
                ))}
                <Button size="sm" variant="secondary" className="rounded-lg text-xs gap-1.5" asChild>
                  <a href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: [VP-${selected.id.slice(0, 8).toUpperCase()}] ${selected.subject}`)}`}>
                    <Mail className="w-3.5 h-3.5" /> Reply by email
                  </a>
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
