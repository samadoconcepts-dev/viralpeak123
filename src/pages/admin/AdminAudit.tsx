import { useEffect, useState, useCallback } from "react";
import AdminLayout from "@/components/admin/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Clock,
  Filter,
} from "lucide-react";

type AuditFilter = "all" | "payments" | "refunds" | "provider_errors" | "failed_orders";

interface AuditItem {
  id: string;
  type: "payment" | "refund" | "provider_error" | "failed_order";
  title: string;
  description: string;
  amount?: number;
  status: string;
  orderId?: string;
  provider?: string;
  externalOrderId?: string;
  error?: string;
  timestamp: string;
}

export default function AdminAudit() {
  const [items, setItems] = useState<AuditItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<AuditFilter>("all");

  const load = useCallback(async () => {
    setLoading(true);
    const results: AuditItem[] = [];

    // Payments & refunds from transactions
    const { data: txns } = await supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    for (const t of txns || []) {
      const isRefund = t.method === "wallet_refund";
      const isDeposit = t.type === "deposit" && !isRefund;
      const isWithdraw = t.type === "withdraw";
      const isSpend = t.type === "spend";

      if (isRefund) {
        results.push({
          id: t.id,
          type: "refund",
          title: "Wallet Refund",
          description: t.description,
          amount: Number(t.amount),
          status: t.status,
          orderId: t.reference?.replace("RFD-", "") || undefined,
          timestamp: t.created_at,
        });
      } else if (isDeposit || isWithdraw || isSpend) {
        results.push({
          id: t.id,
          type: "payment",
          title: isDeposit ? "Deposit" : isWithdraw ? "Withdrawal" : "Spend",
          description: t.description,
          amount: Math.abs(Number(t.amount)),
          status: t.status,
          timestamp: t.created_at,
        });
      }
    }

    // Failed provider orders
    const { data: failedPO } = await supabase
      .from("provider_orders")
      .select("*, provider:smm_providers(name)")
      .eq("status", "failed")
      .order("created_at", { ascending: false })
      .limit(100);

    for (const po of failedPO || []) {
      const provName = Array.isArray(po.provider) ? po.provider[0]?.name : po.provider?.name;
      results.push({
        id: po.id,
        type: "provider_error",
        title: "Provider Routing Failed",
        description: po.error_message || "Unknown error",
        provider: provName || "Unknown",
        orderId: po.order_id,
        externalOrderId: po.external_order_id || undefined,
        status: "failed",
        timestamp: po.created_at,
      });
    }

    // Failed orders
    const { data: failedOrders } = await supabase
      .from("orders")
      .select("id, service, platform, cost, status, created_at")
      .in("status", ["failed", "cancelled"])
      .order("created_at", { ascending: false })
      .limit(100);

    for (const o of failedOrders || []) {
      results.push({
        id: `order-${o.id}`,
        type: "failed_order",
        title: `Order ${o.status}`,
        description: `${o.service} on ${o.platform}`,
        amount: Number(o.cost),
        orderId: o.id,
        status: o.status,
        timestamp: o.created_at,
      });
    }

    results.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    setItems(results);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = filter === "all" ? items : items.filter((i) => {
    if (filter === "payments") return i.type === "payment";
    if (filter === "refunds") return i.type === "refund";
    if (filter === "provider_errors") return i.type === "provider_error";
    if (filter === "failed_orders") return i.type === "failed_order";
    return true;
  });

  const typeIcon: Record<string, React.ReactNode> = {
    payment: <ArrowDownCircle className="w-4 h-4 text-success" />,
    refund: <ArrowUpCircle className="w-4 h-4 text-warning" />,
    provider_error: <AlertTriangle className="w-4 h-4 text-destructive" />,
    failed_order: <XCircle className="w-4 h-4 text-destructive" />,
  };

  const filters: { key: AuditFilter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "payments", label: "Payments" },
    { key: "refunds", label: "Refunds" },
    { key: "provider_errors", label: "Provider Errors" },
    { key: "failed_orders", label: "Failed Orders" },
  ];

  const counts = {
    refunds: items.filter((i) => i.type === "refund").length,
    provider_errors: items.filter((i) => i.type === "provider_error").length,
    failed_orders: items.filter((i) => i.type === "failed_order").length,
  };

  return (
    <AdminLayout title="Audit & Refunds" description="Payment events, refunds, and routing errors">
      {/* Summary Cards */}
      <div className="grid sm:grid-cols-3 gap-3 mb-6">
        {[
          { label: "Refunds", value: counts.refunds, icon: ArrowUpCircle, color: "text-warning" },
          { label: "Provider Errors", value: counts.provider_errors, icon: AlertTriangle, color: "text-destructive" },
          { label: "Failed Orders", value: counts.failed_orders, icon: XCircle, color: "text-destructive" },
        ].map((s) => (
          <Card key={s.label} className="dash-card">
            <CardContent className="p-4">
              <s.icon className={`w-4 h-4 ${s.color} mb-2`} />
              <p className="text-lg font-heading font-bold">{s.value}</p>
              <p className="text-[10px] text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter + Refresh */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <Filter className="w-4 h-4 text-muted-foreground" />
        {filters.map((f) => (
          <Button
            key={f.key}
            size="sm"
            variant={filter === f.key ? "default" : "outline"}
            className="text-xs h-7"
            onClick={() => setFilter(f.key)}
          >
            {f.label}
          </Button>
        ))}
        <Button size="sm" variant="ghost" className="ml-auto" onClick={load} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 mr-1 ${loading ? "animate-spin" : ""}`} /> Refresh
        </Button>
      </div>

      {/* Audit List */}
      <Card className="dash-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Audit Log ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            {loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Loading…</p>
            ) : filtered.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="w-8 h-8 text-success/30 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No audit items found</p>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3) }}
                    className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 border border-border"
                  >
                    <div className="mt-0.5 shrink-0">{typeIcon[item.type]}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-xs font-semibold truncate">{item.title}</p>
                        <Badge variant="outline" className="text-[9px] shrink-0">{item.status}</Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">{item.description}</p>
                      <div className="flex items-center gap-3 mt-1 text-[10px] text-muted-foreground">
                        {item.amount !== undefined && (
                          <span className="font-medium text-foreground">{formatNaira(item.amount)}</span>
                        )}
                        {item.provider && <span>Provider: {item.provider}</span>}
                        {item.orderId && <span>Order: {item.orderId.slice(0, 8)}…</span>}
                        <span className="ml-auto flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(item.timestamp).toLocaleString()}
                        </span>
                      </div>
                      {item.error && (
                        <p className="text-[10px] text-destructive mt-1 truncate">Error: {item.error}</p>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
