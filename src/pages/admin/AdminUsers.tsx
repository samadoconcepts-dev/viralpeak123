import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trash2, Shield, Search, UserCheck, UserX, Mail } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import AdminLayout from "@/components/admin/AdminLayout";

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
  const [search, setSearch] = useState("");
  const { toast } = useToast();

  const load = async () => {
    const [pRes, rRes] = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("*"),
    ]);
    setProfiles(pRes.data ?? []);
    setRoles(rRes.data ?? []);
  };

  useEffect(() => { load(); }, []);

  const toggleAdmin = async (userId: string, isCurrentlyAdmin: boolean) => {
    if (isCurrentlyAdmin) {
      await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", "admin");
    } else {
      await supabase.from("user_roles").insert({ user_id: userId, role: "admin" });
    }
    toast({ title: isCurrentlyAdmin ? "Admin role removed" : "Admin role granted" });
    load();
  };

  const deleteProfile = async (profile: Profile) => {
    await supabase.from("profiles").delete().eq("id", profile.id);
    toast({ title: "Profile deleted" });
    load();
  };

  const isAdmin = (userId: string) => roles.some((r) => r.user_id === userId && r.role === "admin");

  const filtered = profiles.filter((p) =>
    (p.display_name ?? "").toLowerCase().includes(search.toLowerCase())
  );

  const adminCount = profiles.filter((p) => isAdmin(p.user_id)).length;

  return (
    <AdminLayout title="Users" description={`${profiles.length} total users · ${adminCount} admins`}>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total Users", value: profiles.length, icon: UserCheck, color: "text-blue-500", bg: "bg-blue-500/10" },
            { label: "Admins", value: adminCount, icon: Shield, color: "text-amber-500", bg: "bg-amber-500/10" },
            { label: "Regular Users", value: profiles.length - adminCount, icon: UserX, color: "text-muted-foreground", bg: "bg-muted" },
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
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No users found</TableCell></TableRow>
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
                            <span className="font-medium text-sm">{p.display_name || "—"}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={isAdmin(p.user_id) ? "default" : "secondary"} className="text-[10px]">
                            {isAdmin(p.user_id) ? "Admin" : "User"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(p.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right space-x-1">
                          <Button size="sm" variant="outline" className="gap-1" onClick={() => toggleAdmin(p.user_id, isAdmin(p.user_id))}>
                            <Shield className="w-3 h-3" />
                            {isAdmin(p.user_id) ? "Remove Admin" : "Make Admin"}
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
      </motion.div>
    </AdminLayout>
  );
}
