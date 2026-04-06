import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminLayout from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatNaira } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  Activity, Server, TrendingUp, AlertTriangle, CheckCircle2,
  Clock, Loader2, RefreshCw, Zap, DollarSign, ArrowRight
} from "lucide-react";

interface LogEntry {
  id: string;
  provider_id: string;
  order_id: string | null;
  action: string;
  request_url: string;
  response_status: number | null;
  error: string | null;
  duration_ms: number | null;
  created_at: string;
  provider?: { name: string };
}

interface ProviderOrder {
  id: string;
  order_id: string;
  provider_id: string;
  external_order_id: string | null;
  status: string;
  attempt_number: number;
  cost_from_provider: number;
  charge: number;
  profit: number;
  created_at: string;
  provider?: { name: string };
}

export default function AdminApiDashboard() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [providerOrders, setProviderOrders] = useState<ProviderOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [exchangeRate, setExchangeRate] = useState(1650);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: l }, { data: po }, { data: rateData }] = await Promise.all([
      supabase.from("api_logs").select("*, provider:smm_providers(name)").order("created_at", { ascending: false }).limit(50),
      supabase.from("provider_orders").select("*, provider:smm_providers(name)").order("created_at", { ascending: false }).limit(100),
      supabase.from("site_settings").select("value").eq("key", "exchange_rate").maybeSingle(),
    ]);
    setLogs((l as any) || []);
    setProviderOrders((po as any) || []);
    if (rateData?.value && typeof rateData.value === "object" && "usd_to_ngn" in (rateData.value as any)) {
      setExchangeRate(Number((rateData.value as any).usd_to_ngn) || 1650);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Provider values are stored in USD — convert to NGN for display
  const toNgn = (usd: number) => usd * exchangeRate;
  const totalProfit = providerOrders.reduce((s, o) => s + Number(o.profit), 0);
  const totalProviderCost = providerOrders.reduce((s, o) => s + Number(o.cost_from_provider), 0);
  const successOrders = providerOrders.filter(o => ["completed", "processing"].includes(o.status)).length;
  const failedOrders = providerOrders.filter(o => o.status === "failed").length;
  const avgDuration = logs.length > 0 ? Math.round(logs.reduce((s, l) => s + (l.duration_ms || 0), 0) / logs.length) : 0;

  const filteredOrders = filter === "all" ? providerOrders : providerOrders.filter(o => o.status === filter);

  const statusStyles: Record<string, string> = {
    pending: "bg-warning/15 text-warning border-warning/25",
    processing: "bg-info/15 text-info border-info/25",
    completed: "bg-success/15 text-success border-success/25",
    failed: "bg-destructive/15 text-destructive border-destructive/25",
    cancelled: "bg-muted text-muted-foreground border-border",
  };

  return (
    <AdminLayout title="API Dashboard">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {[
          { label: "Total Profit", value: formatNaira(toNgn(totalProfit)), icon: DollarSign, color: "text-success" },
          { label: "Provider Cost", value: formatNaira(toNgn(totalProviderCost)), icon: TrendingUp, color: "text-info" },
          { label: "Routed Orders", value: providerOrders.length, icon: Zap, color: "text-primary" },
          { label: "Success Rate", value: providerOrders.length > 0 ? `${Math.round((successOrders / providerOrders.length) * 100)}%` : "—", icon: CheckCircle2, color: "text-success" },
          { label: "Avg Response", value: `${avgDuration}ms`, icon: Clock, color: "text-warning" },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="dash-card">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <s.icon className={`w-3.5 h-3.5 ${s.color}`} />
                  <span className="text-[10px] text-muted-foreground">{s.label}</span>
                </div>
                <p className="text-lg font-heading font-bold">{s.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Provider Orders */}
      <Card className="dash-card mb-6">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">Provider Orders</CardTitle>
            <div className="flex gap-2">
              <Select value={filter} onValueChange={setFilter}>
                <SelectTrigger className="w-32 text-xs h-7"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["all", "pending", "processing", "completed", "failed"].map(s => (
                    <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button size="sm" variant="outline" onClick={load} className="h-7 gap-1">
                <RefreshCw className="w-3 h-3" /> Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
          ) : filteredOrders.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">No provider orders yet</div>
          ) : (
            <div className="divide-y divide-border">
              {filteredOrders.slice(0, 50).map((o) => {
                const prov = Array.isArray(o.provider) ? o.provider[0] : o.provider;
                return (
                  <div key={o.id} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors text-xs gap-2 flex-wrap">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{prov?.name || "Unknown"}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        Ext: {o.external_order_id || "—"} · Attempt #{o.attempt_number}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">Cost</p>
                        <p className="font-mono">{formatNaira(toNgn(o.cost_from_provider))}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">Profit</p>
                        <p className="font-mono text-success">{formatNaira(toNgn(o.profit))}</p>
                      </div>
                      <Badge variant="outline" className={`text-[9px] ${statusStyles[o.status] || ""}`}>{o.status}</Badge>
                      <span className="text-[10px] text-muted-foreground hidden sm:block">
                        {new Date(o.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* API Logs */}
      <Card className="dash-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary" /> Recent API Logs
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {logs.length === 0 ? (
            <div className="text-center py-12 text-sm text-muted-foreground">No API logs yet</div>
          ) : (
            <div className="divide-y divide-border">
              {logs.slice(0, 30).map((log) => {
                const prov = Array.isArray(log.provider) ? log.provider[0] : log.provider;
                const isError = log.error || (log.response_status && log.response_status >= 400);
                return (
                  <div key={log.id} className="flex items-center justify-between p-3 hover:bg-muted/30 transition-colors text-xs gap-2 flex-wrap">
                    <div className="flex items-center gap-2 min-w-0">
                      {isError ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium truncate">{log.action} — {prov?.name || "Unknown"}</p>
                        {log.error && <p className="text-[10px] text-destructive truncate">{log.error}</p>}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {log.response_status && (
                        <Badge variant="outline" className={`text-[9px] ${log.response_status < 400 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"}`}>
                          {log.response_status}
                        </Badge>
                      )}
                      {log.duration_ms && (
                        <span className="text-[10px] text-muted-foreground">{log.duration_ms}ms</span>
                      )}
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(log.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </AdminLayout>
  );
}
