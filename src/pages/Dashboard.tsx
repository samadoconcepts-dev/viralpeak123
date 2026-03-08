import { useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Wallet,
  ShoppingCart,
  Clock,
  CheckCircle2,
  Plus,
  ArrowLeft,
  TrendingUp,
  Package,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const mockOrders = [
  { id: "#84921", service: "Instagram Followers", quantity: 5000, status: "completed", date: "2025-06-01", cost: "$4.50" },
  { id: "#84920", service: "YouTube Views", quantity: 10000, status: "in_progress", date: "2025-06-01", cost: "$8.00" },
  { id: "#84919", service: "TikTok Likes", quantity: 2000, status: "completed", date: "2025-05-31", cost: "$1.80" },
  { id: "#84918", service: "Twitter Followers", quantity: 1000, status: "pending", date: "2025-05-30", cost: "$3.20" },
  { id: "#84917", service: "Facebook Page Likes", quantity: 500, status: "completed", date: "2025-05-29", cost: "$2.50" },
  { id: "#84916", service: "Instagram Likes", quantity: 3000, status: "completed", date: "2025-05-28", cost: "$2.10" },
];

const statusColor: Record<string, string> = {
  completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  in_progress: "bg-primary/10 text-primary border-primary/20",
  pending: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
};

const statusLabel: Record<string, string> = {
  completed: "Completed",
  in_progress: "In Progress",
  pending: "Pending",
};

const Dashboard = () => {
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState("");

  return (
    <div className="min-h-screen bg-secondary/30">
      {/* Top bar */}
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </a>
          <h1 className="font-heading font-bold text-foreground">Dashboard</h1>
          <Button variant="outline" size="sm">Sign Out</Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-8">
        {/* Stats row */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Wallet, label: "Balance", value: "$124.50", accent: true },
            { icon: ShoppingCart, label: "Total Orders", value: "348" },
            { icon: CheckCircle2, label: "Completed", value: "312" },
            { icon: TrendingUp, label: "This Month", value: "$48.20" },
          ].map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
            >
              <Card className={s.accent ? "border-primary/30 bg-primary/5" : ""}>
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center ${s.accent ? "gradient-primary" : "bg-accent"}`}>
                    <s.icon className={`w-5 h-5 ${s.accent ? "text-primary-foreground" : "text-primary"}`} />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                    <p className="font-heading text-xl font-bold text-foreground">{s.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Quick Order Form */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="lg:row-span-1">
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Plus className="w-5 h-5 text-primary" />
                  Quick Order
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Platform</label>
                  <Select>
                    <SelectTrigger>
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
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Service</label>
                  <Select>
                    <SelectTrigger>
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
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Link</label>
                  <Input
                    placeholder="https://instagram.com/yourprofile"
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Quantity</label>
                  <Input
                    type="number"
                    placeholder="1000"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </div>
                <div className="bg-accent rounded-lg p-3 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Estimated Cost</span>
                  <span className="font-heading font-bold text-primary">$0.90</span>
                </div>
                <Button className="w-full gap-2">
                  <ShoppingCart className="w-4 h-4" />
                  Place Order
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Order History */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2"
          >
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Package className="w-5 h-5 text-primary" />
                  Order History
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium">ID</th>
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium">Service</th>
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden sm:table-cell">Qty</th>
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium">Status</th>
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium hidden md:table-cell">Date</th>
                        <th className="text-right py-3 px-2 text-muted-foreground font-medium">Cost</th>
                      </tr>
                    </thead>
                    <tbody>
                      {mockOrders.map((order) => (
                        <tr key={order.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                          <td className="py-3 px-2 font-mono text-xs text-muted-foreground">{order.id}</td>
                          <td className="py-3 px-2 font-medium text-foreground">{order.service}</td>
                          <td className="py-3 px-2 text-muted-foreground hidden sm:table-cell">{order.quantity.toLocaleString()}</td>
                          <td className="py-3 px-2">
                            <Badge variant="outline" className={`text-xs ${statusColor[order.status]}`}>
                              {statusLabel[order.status]}
                            </Badge>
                          </td>
                          <td className="py-3 px-2 text-muted-foreground hidden md:table-cell">{order.date}</td>
                          <td className="py-3 px-2 text-right font-medium text-foreground">{order.cost}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground">Showing 6 of 348 orders</p>
                  <Button variant="outline" size="sm">View All</Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Add funds */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Card>
            <CardContent className="flex flex-col sm:flex-row items-center justify-between gap-4 p-6">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-primary-foreground" />
                </div>
                <div>
                  <p className="font-heading font-semibold text-foreground">Add Funds to Your Wallet</p>
                  <p className="text-sm text-muted-foreground">Minimum deposit $1.00. Instant top-up via crypto, cards, or PayPal.</p>
                </div>
              </div>
              <div className="flex gap-3 w-full sm:w-auto">
                <Input placeholder="$10.00" className="w-28" />
                <Button className="gap-2">
                  <Plus className="w-4 h-4" />
                  Add Funds
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
};

export default Dashboard;
