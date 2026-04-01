import { useEffect, useState, useCallback } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { Shield, Bell, ArrowDownCircle, AlertTriangle, ArrowUpCircle, XCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatNaira } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AdminNotif {
  id: string;
  title: string;
  message: string;
  type: "deposit" | "withdraw" | "refund" | "routing_fail" | "completed";
  timestamp: Date;
}

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  const [notifs, setNotifs] = useState<AdminNotif[]>([]);

  const addNotif = useCallback((n: Omit<AdminNotif, "id" | "timestamp">) => {
    setNotifs((prev) => [
      { ...n, id: crypto.randomUUID(), timestamp: new Date() },
      ...prev.slice(0, 49),
    ]);
  }, []);

  useEffect(() => {
    const txChannel = supabase
      .channel("admin-tx-notifs")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "transactions" }, (payload) => {
        const t = payload.new as any;
        if (t.type === "deposit" && t.method !== "wallet_refund" && t.method !== "referral") {
          addNotif({ title: "New Deposit", message: `${formatNaira(t.amount)} via ${t.method}`, type: "deposit" });
        } else if (t.type === "withdraw") {
          addNotif({ title: "Withdrawal Request", message: `${formatNaira(Math.abs(t.amount))}`, type: "withdraw" });
        } else if (t.method === "wallet_refund") {
          addNotif({ title: "Wallet Refund", message: t.description, type: "refund" });
        }
      })
      .subscribe();

    const poChannel = supabase
      .channel("admin-po-notifs")
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "provider_orders" }, (payload) => {
        const po = payload.new as any;
        if (po.status === "failed") {
          addNotif({ title: "Routing Failed", message: po.error_message || "Provider error", type: "routing_fail" });
        } else if (po.status === "completed") {
          addNotif({ title: "Order Delivered", message: `External #${po.external_order_id}`, type: "completed" });
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(txChannel);
      supabase.removeChannel(poChannel);
    };
  }, [addNotif]);

  const notifIcon: Record<string, React.ReactNode> = {
    deposit: <ArrowDownCircle className="w-3.5 h-3.5 text-success" />,
    withdraw: <ArrowUpCircle className="w-3.5 h-3.5 text-warning" />,
    refund: <ArrowUpCircle className="w-3.5 h-3.5 text-warning" />,
    routing_fail: <AlertTriangle className="w-3.5 h-3.5 text-destructive" />,
    completed: <XCircle className="w-3.5 h-3.5 text-success" />,
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 admin-body">
          <header className="h-14 flex items-center border-b px-4 md:px-6 gap-3 sticky top-0 z-40 admin-header">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="h-5 w-px bg-border/40" />
            <div className="flex items-center gap-2.5 min-w-0">
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <h1 className="font-heading font-bold text-base text-foreground truncate">{title}</h1>
              {description && (
                <span className="text-xs text-muted-foreground hidden md:block">— {description}</span>
              )}
            </div>
            <div className="ml-auto flex items-center gap-2">
              {/* Notification Bell */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="relative h-8 w-8">
                    <Bell className="w-4 h-4 text-muted-foreground" />
                    {notifs.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
                        {Math.min(notifs.length, 99)}
                      </span>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <div className="flex items-center justify-between p-2 border-b">
                    <span className="text-xs font-semibold">Admin Notifications</span>
                    {notifs.length > 0 && (
                      <Button variant="ghost" size="sm" className="text-[10px] h-6" onClick={() => setNotifs([])}>
                        Clear
                      </Button>
                    )}
                  </div>
                  <ScrollArea className="max-h-64">
                    {notifs.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">No notifications yet</p>
                    ) : (
                      notifs.map((n) => (
                        <div key={n.id} className="flex items-start gap-2 p-2 hover:bg-muted/50 border-b border-border/50">
                          <div className="mt-0.5">{notifIcon[n.type]}</div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium">{n.title}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{n.message}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </ScrollArea>
                </DropdownMenuContent>
              </DropdownMenu>

              <span className="text-[10px] font-bold tracking-wider uppercase bg-primary/15 text-primary border border-primary/25 px-2 py-0.5 rounded-md">
                Admin
              </span>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
