import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import {
  Zap,
  ArrowLeft,
  Copy,
  Check,
  Key,
  Send,
  Package,
  Clock,
  Wallet,
  ListOrdered,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

const baseUrl = "https://api.buzzpanel.com/v1";

const endpoints = [
  {
    method: "POST",
    path: "/order",
    title: "Create Order",
    icon: Send,
    description: "Place a new service order. Returns an order ID for tracking.",
    params: [
      { name: "service_id", type: "integer", required: true, desc: "Service ID from the services list" },
      { name: "link", type: "string", required: true, desc: "URL to the target profile or post" },
      { name: "quantity", type: "integer", required: true, desc: "Number of units to order" },
    ],
    response: `{
  "success": true,
  "order": {
    "id": 84921,
    "service_id": 1,
    "status": "pending",
    "quantity": 5000,
    "charge": 4.50,
    "created_at": "2025-06-01T12:00:00Z"
  }
}`,
    errors: [
      { code: 400, message: "Invalid parameters" },
      { code: 402, message: "Insufficient balance" },
      { code: 404, message: "Service not found" },
    ],
  },
  {
    method: "GET",
    path: "/order/:id",
    title: "Order Status",
    icon: Package,
    description: "Check the current status and progress of an existing order.",
    params: [
      { name: "id", type: "integer", required: true, desc: "Order ID returned from Create Order" },
    ],
    response: `{
  "success": true,
  "order": {
    "id": 84921,
    "service_id": 1,
    "status": "in_progress",
    "quantity": 5000,
    "start_count": 12400,
    "remains": 2100,
    "charge": 4.50,
    "created_at": "2025-06-01T12:00:00Z"
  }
}`,
    errors: [
      { code: 404, message: "Order not found" },
    ],
  },
  {
    method: "GET",
    path: "/services",
    title: "List Services",
    icon: ListOrdered,
    description: "Retrieve all available services with pricing and limits.",
    params: [],
    response: `{
  "success": true,
  "services": [
    {
      "id": 1,
      "name": "Instagram Followers (Real)",
      "platform": "instagram",
      "category": "Followers",
      "price_per_k": 0.90,
      "min": 100,
      "max": 100000,
      "speed": "0-12h"
    }
  ]
}`,
    errors: [],
  },
  {
    method: "GET",
    path: "/balance",
    title: "Check Balance",
    icon: Wallet,
    description: "Returns the current account balance and currency.",
    params: [],
    response: `{
  "success": true,
  "balance": 124.50,
  "currency": "USD"
}`,
    errors: [],
  },
  {
    method: "POST",
    path: "/refill",
    title: "Refill Order",
    icon: RefreshCw,
    description: "Request a refill for a completed order that has experienced a drop.",
    params: [
      { name: "order_id", type: "integer", required: true, desc: "Original order ID to refill" },
    ],
    response: `{
  "success": true,
  "refill": {
    "id": 3021,
    "order_id": 84921,
    "status": "pending",
    "created_at": "2025-06-05T08:30:00Z"
  }
}`,
    errors: [
      { code: 404, message: "Order not found" },
      { code: 409, message: "Refill already requested" },
    ],
  },
];

const methodColor: Record<string, string> = {
  GET: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400",
  POST: "bg-primary/10 text-primary border-primary/20",
};

const rateLimits = [
  { plan: "Starter", limit: "100 req/min" },
  { plan: "Pro", limit: "500 req/min" },
  { plan: "Agency", limit: "2,000 req/min" },
  { plan: "Enterprise", limit: "Custom" },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className="p-1.5 rounded-md hover:bg-muted/60 transition-colors text-muted-foreground hover:text-foreground"
      aria-label="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

const ApiDocs = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" />
            Home
          </a>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">API Docs</span>
          </div>
          <Button size="sm" className="rounded-lg shadow-professional" asChild>
            <a href="/dashboard">Dashboard</a>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Intro */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-3">
            API <span className="text-gradient-primary">Documentation</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
            Integrate BuzzPanel into your own platform, panel, or workflow. Our RESTful API supports all services with simple JSON requests.
          </p>
        </motion.div>

        {/* Auth section */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mb-10">
          <Card className="shadow-professional border-border/60">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                  <Key className="w-4 h-4 text-primary" />
                </div>
                Authentication
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                All requests require an API key sent via the <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono text-foreground">Authorization</code> header.
              </p>
              <div className="bg-muted/50 dark:bg-muted rounded-lg p-3 flex items-center justify-between gap-3">
                <code className="text-xs font-mono text-foreground truncate">
                  Authorization: Bearer YOUR_API_KEY
                </code>
                <CopyButton text="Authorization: Bearer YOUR_API_KEY" />
              </div>
              <p className="text-xs text-muted-foreground">
                Generate your API key in <a href="/dashboard" className="text-primary hover:underline font-medium">Dashboard &rarr; Settings &rarr; API</a>
              </p>
            </CardContent>
          </Card>
        </motion.div>

        {/* Base URL */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mb-10">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Base URL</p>
          <div className="bg-muted/50 dark:bg-muted rounded-lg p-3 flex items-center justify-between gap-3">
            <code className="text-sm font-mono text-foreground">{baseUrl}</code>
            <CopyButton text={baseUrl} />
          </div>
        </motion.div>

        {/* Endpoints */}
        <div className="space-y-6 mb-16">
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em]">Endpoints</p>
          {endpoints.map((ep, i) => (
            <motion.div
              key={ep.path}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 + i * 0.04 }}
            >
              <Card className="shadow-professional border-border/60 overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                      <ep.icon className="w-4 h-4 text-primary" />
                    </div>
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Badge variant="outline" className={`text-[10px] font-bold shrink-0 ${methodColor[ep.method]}`}>
                        {ep.method}
                      </Badge>
                      <code className="text-sm font-mono text-foreground truncate">{ep.path}</code>
                    </div>
                    <span className="text-sm font-heading font-semibold text-foreground hidden sm:block">{ep.title}</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">{ep.description}</p>

                  {ep.params.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Parameters</p>
                      <div className="border border-border/60 rounded-lg overflow-hidden">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="bg-muted/40 dark:bg-muted/60">
                              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Name</th>
                              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Type</th>
                              <th className="text-left py-2 px-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">Description</th>
                            </tr>
                          </thead>
                          <tbody>
                            {ep.params.map((p) => (
                              <tr key={p.name} className="border-t border-border/30">
                                <td className="py-2 px-3">
                                  <code className="text-xs font-mono text-foreground">{p.name}</code>
                                  {p.required && <span className="text-destructive text-[10px] ml-1">*</span>}
                                </td>
                                <td className="py-2 px-3 text-xs text-muted-foreground">{p.type}</td>
                                <td className="py-2 px-3 text-xs text-muted-foreground hidden sm:table-cell">{p.desc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <Tabs defaultValue="response" className="w-full">
                    <TabsList className="h-8">
                      <TabsTrigger value="response" className="text-xs h-7">Response</TabsTrigger>
                      <TabsTrigger value="curl" className="text-xs h-7">cURL</TabsTrigger>
                      {ep.errors.length > 0 && <TabsTrigger value="errors" className="text-xs h-7">Errors</TabsTrigger>}
                    </TabsList>
                    <TabsContent value="response">
                      <div className="relative bg-muted/50 dark:bg-muted rounded-lg p-3 mt-1">
                        <div className="absolute top-2 right-2">
                          <CopyButton text={ep.response} />
                        </div>
                        <pre className="text-xs font-mono text-foreground/80 overflow-x-auto whitespace-pre">{ep.response}</pre>
                      </div>
                    </TabsContent>
                    <TabsContent value="curl">
                      <div className="relative bg-muted/50 dark:bg-muted rounded-lg p-3 mt-1">
                        <div className="absolute top-2 right-2">
                          <CopyButton text={`curl -X ${ep.method} "${baseUrl}${ep.path}" \\\n  -H "Authorization: Bearer YOUR_API_KEY" \\\n  -H "Content-Type: application/json"${ep.params.length > 0 && ep.method === "POST" ? ` \\\n  -d '${JSON.stringify(Object.fromEntries(ep.params.map(p => [p.name, p.type === "integer" ? 1000 : "https://example.com"])))}'` : ""}`} />
                        </div>
                        <pre className="text-xs font-mono text-foreground/80 overflow-x-auto whitespace-pre">
{`curl -X ${ep.method} "${baseUrl}${ep.path}" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json"${ep.params.length > 0 && ep.method === "POST" ? ` \\
  -d '${JSON.stringify(Object.fromEntries(ep.params.map(p => [p.name, p.type === "integer" ? 1000 : "https://example.com"])), null, 2)}'` : ""}`}
                        </pre>
                      </div>
                    </TabsContent>
                    {ep.errors.length > 0 && (
                      <TabsContent value="errors">
                        <div className="space-y-1.5 mt-1">
                          {ep.errors.map((err) => (
                            <div key={err.code} className="flex items-center gap-2 text-xs bg-muted/50 dark:bg-muted rounded-lg px-3 py-2">
                              <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0" />
                              <code className="font-mono font-bold text-foreground">{err.code}</code>
                              <span className="text-muted-foreground">{err.message}</span>
                            </div>
                          ))}
                        </div>
                      </TabsContent>
                    )}
                  </Tabs>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Rate Limits */}
        <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-16">
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">Rate Limits</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {rateLimits.map((r) => (
              <Card key={r.plan} className="text-center shadow-professional border-border/60">
                <CardContent className="p-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-1">{r.plan}</p>
                  <p className="font-heading text-lg font-bold text-foreground">{r.limit}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Status Codes */}
        <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-16">
          <p className="text-xs font-semibold text-primary uppercase tracking-[0.15em] mb-4">Status Codes</p>
          <Card className="shadow-professional border-border/60 overflow-hidden">
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 dark:bg-muted/60 border-b border-border/60">
                    <th className="text-left py-2.5 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Code</th>
                    <th className="text-left py-2.5 px-4 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Meaning</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {[
                    { code: "200", desc: "Request successful" },
                    { code: "400", desc: "Bad request or invalid parameters" },
                    { code: "401", desc: "Unauthorized. Check your API key" },
                    { code: "402", desc: "Insufficient account balance" },
                    { code: "404", desc: "Resource not found" },
                    { code: "409", desc: "Conflict (e.g. duplicate refill)" },
                    { code: "429", desc: "Rate limit exceeded" },
                    { code: "500", desc: "Internal server error" },
                  ].map((s) => (
                    <tr key={s.code}>
                      <td className="py-2.5 px-4"><code className="text-xs font-mono font-bold text-foreground">{s.code}</code></td>
                      <td className="py-2.5 px-4 text-xs text-muted-foreground">{s.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="rounded-2xl gradient-primary p-10 md:p-14 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_50%)]" />
          <div className="relative z-10 max-w-md mx-auto">
            <h2 className="font-heading text-2xl md:text-3xl font-bold text-primary-foreground mb-3 tracking-tight">
              Start Building Today
            </h2>
            <p className="text-primary-foreground/75 text-sm mb-6 leading-relaxed">
              Generate your API key and start integrating BuzzPanel services into your platform in minutes.
            </p>
            <Button size="lg" variant="secondary" className="gap-2 font-semibold rounded-lg shadow-elevated" asChild>
              <a href="/dashboard">Go to Dashboard</a>
            </Button>
          </div>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default ApiDocs;
