import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  ShoppingCart,
  CheckCircle2,
  Plus,
  TrendingUp,
  Package,
  CreditCard,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";

const mockOrders = [
  { id: "#84921", service: "Instagram Followers", quantity: 5000, status: "completed", date: "2025-06-01", cost: "$4.50" },
  { id: "#84920", service: "YouTube Views", quantity: 10000, status: "in_progress", date: "2025-06-01", cost: "$8.00" },
  { id: "#84919", service: "TikTok Likes", quantity: 2000, status: "completed", date: "2025-05-31", cost: "$1.80" },
  { id: "#84918", service: "Twitter Followers", quantity: 1000, status: "pending", date: "2025-05-30", cost: "$3.20" },
  { id: "#84917", service: "Facebook Page Likes", quantity: 500, status: "completed", date: "2025-05-29", cost: "$2.50" },
  { id: "#84916", service: "Instagram Likes", quantity: 3000, status: "completed", date: "2025-05-28", cost: "$2.10" },
];

const statusStyles: Record<string, string> = {
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  in_progress: "bg-accent text-accent-foreground border-primary/20",
  pending: "bg-amber-50 text-amber-700 border-amber-200",
};

const statusLabel: Record<string, string> = {
  completed: "Completed",
  in_progress: "In Progress",
  pending: "Pending",
};

const Dashboard = () => {
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState("");

  const statCards = [
    { icon: Wallet, label: "Balance", value: "$124.50", accent: true },
    { icon: ShoppingCart, label: "Total Orders", value: "348", accent: false },
    { icon: CheckCircle2, label: "Completed", value: "312", accent: false },
    { icon: TrendingUp, label: "This Month", value: "$48.20", accent: false },
  ];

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
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">Dashboard</span>
          </div>
          <Button variant="ghost" size="sm" className="text-muted-foreground">Sign Out</Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-6 max-w-6xl">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
            >
              <Card className={`shadow-professional ${s.accent ? "border-primary/20" : "border-border/60"}`}>
                <CardContent className="flex items-center gap-3.5 p-4 md:p-5">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${s.accent ? "gradient-primary" : "bg-accent"}`}>
                    <s.icon className={`w-4.5 h-4.5 ${s.accent ? "text-primary-foreground" : "text-primary"}`} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
                    <p className="font-heading text-lg md:text-xl font-bold text-foreground truncate">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          {/* Quick Order */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card className="shadow-professional border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                  <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                    <Plus className="w-4 h-4 text-primary" />
                  </div>
                  New Order
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3.5">
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Platform</label>
                  <Select>
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select platform" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="instagram">Instagram</SelectItem>
                      <SelectItem value="youtube">YouTube</SelectItem>
                      <SelectItem value="tiktok">TikTok</SelectItem>
                      <SelectItem value="twitter">Twitter / X</SelectItem>
                      <SelectItem value="facebook">Facebook</SelectItem>
                      <SelectItem value="telegram">Telegram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Service</label>
                  <Select>
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Select service" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="followers">Followers</SelectItem>
                      <SelectItem value="likes">Likes</SelectItem>
                      <SelectItem value="views">Views</SelectItem>
                      <SelectItem value="comments">Comments</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Link</label>
                  <Input
                    placeholder="https://instagram.com/profile"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Quantity</label>
                  <Input
                    type="number"
                    placeholder="1000"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="h-10"
                  />
                </div>
                <div className="bg-accent/60 rounded-lg p-3 flex items-center justify-between border border-primary/10">
                  <span className="text-xs text-muted-foreground font-medium">Estimated Cost</span>
                  <span className="font-heading font-bold text-primary text-sm">$0.90</span>
                </div>
                <Button className="w-full h-10 gap-2 rounded-lg font-semibold">
                  <ShoppingCart className="w-4 h-4" />
                  Place Order
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Order History */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="lg:col-span-2"
          >
            <Card className="shadow-professional border-border/60">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                    <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center">
                      <Package className="w-4 h-4 text-primary" />
                    </div>
                    Order History
                  </CardTitle>
                  <Badge variant="secondary" className="text-xs font-medium">348 total</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto -mx-6 px-6">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/60">
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">ID</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Service</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider hidden sm:table-cell">Qty</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Status</th>
                        <th className="text-left py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider hidden md:table-cell">Date</th>
                        <th className="text-right py-2.5 px-2 text-xs text-muted-foreground font-semibold uppercase tracking-wider">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockOrders.map((order, idx) => (
                        <tr key={order.id} className={`hover:bg-muted/30 transition-colors ${idx < mockOrders.length - 1 ? "border-b border-border/30" : ""}`}>
                          <td className="py-3 px-2 font-mono text-xs text-muted-foreground">{order.id}</td>
                          <td className="py-3 px-2 font-medium text-foreground text-sm">{order.service}</td>
                          <td className="py-3 px-2 text-muted-foreground text-sm hidden sm:table-cell">{order.quantity.toLocaleString()}</td>
                          <td className="py-3 px-2">
                            <Badge variant="outline" className={`text-[10px] font-semibold px-2 py-0.5 ${statusStyles[order.status]}`}>
                              {statusLabel[order.status]}
                            </Badge>
                          </td>
                          <td className="py-3 px-2 text-muted-foreground text-sm hidden md:table-cell">{order.date}</td>
                          <td className="py-3 px-2 text-right font-semibold text-foreground text-sm">{order.cost}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-border/50">
                  <p className="text-xs text-muted-foreground">Showing 6 of 348 orders</p>
                  <Button variant="ghost" size="sm" className="text-xs text-primary font-semibold h-8">View All</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Add Funds */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
        >
          <Card className="shadow-professional border-border/60">
            <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-heading font-semibold text-sm text-foreground">Add Funds</p>
                  <p className="text-xs text-muted-foreground">Min. $1.00. Instant via crypto, cards, or PayPal.</p>
                </div>
              </div>
              <div className="flex gap-2.5 w-full sm:w-auto">
                <Input placeholder="$10.00" className="w-24 h-10" />
                <Button className="gap-2 h-10 rounded-lg font-semibold">
                  <Plus className="w-4 h-4" />
                  Add Funds
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default Dashboard;
