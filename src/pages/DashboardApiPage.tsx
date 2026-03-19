import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Code, Copy, Eye, EyeOff, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function DashboardApi() {
  const [showKey, setShowKey] = useState(false);
  const { toast } = useToast();
  const apiKey = "bz_live_xxxxxxxxxxxxxxxxxxxx";

  return (
    <DashboardLayout title="API">
      <Card className="dash-card mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm">API Key</CardTitle>
            <Badge variant="outline" className="text-[10px] bg-success/15 text-success border-success/25">Active</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <Input
              value={showKey ? apiKey : "bz_live_••••••••••••••••••••"}
              readOnly
              className="text-xs font-mono"
            />
            <Button size="icon" variant="outline" className="shrink-0" onClick={() => setShowKey(!showKey)}>
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
            <Button size="icon" variant="outline" className="shrink-0" onClick={() => {
              navigator.clipboard.writeText(apiKey);
              toast({ title: "Copied!" });
            }}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
          <Button variant="outline" size="sm" className="mt-3 gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Regenerate Key
          </Button>
        </CardContent>
      </Card>

      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Quick Start</CardTitle></CardHeader>
        <CardContent>
          <pre className="p-4 rounded-lg bg-muted/50 border border-border text-[11px] font-mono overflow-x-auto">
{`curl -X POST https://api.buzzpanel.com/v1/orders \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "service": "instagram-followers",
    "link": "https://instagram.com/user",
    "quantity": 1000
  }'`}
          </pre>
        </CardContent>
      </Card>

      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Endpoints</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[
              { method: "POST", path: "/v1/orders", desc: "Create a new order" },
              { method: "GET", path: "/v1/orders/:id", desc: "Get order status" },
              { method: "GET", path: "/v1/services", desc: "List all services" },
              { method: "GET", path: "/v1/balance", desc: "Check wallet balance" },
            ].map((e) => (
              <div key={e.path} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border">
                <Badge variant="outline" className={`text-[10px] font-mono ${e.method === "POST" ? "bg-primary/15 text-primary border-primary/25" : "bg-info/15 text-info border-info/25"}`}>
                  {e.method}
                </Badge>
                <code className="text-xs font-mono text-foreground/80">{e.path}</code>
                <span className="text-[10px] text-muted-foreground ml-auto hidden sm:block">{e.desc}</span>
              </div>
            ))}
          </div>
          <Button variant="outline" size="sm" className="mt-4 text-xs" asChild>
            <a href="/api-docs">View Full Documentation</a>
          </Button>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
