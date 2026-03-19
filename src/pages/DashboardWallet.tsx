import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, ArrowDownLeft, ArrowUpRight, CreditCard, Bitcoin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardWallet() {
  return (
    <DashboardLayout title="Wallet">
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Card className="dash-card sm:col-span-2">
          <CardContent className="p-6">
            <p className="text-xs text-muted-foreground mb-1">Available Balance</p>
            <p className="text-3xl font-heading font-bold text-foreground">$0.00</p>
            <div className="flex gap-2 mt-4">
              <Button size="sm" className="gap-1.5"><ArrowDownLeft className="w-3.5 h-3.5" /> Deposit</Button>
              <Button size="sm" variant="outline" className="gap-1.5"><ArrowUpRight className="w-3.5 h-3.5" /> Withdraw</Button>
            </div>
          </CardContent>
        </Card>
        <Card className="dash-card">
          <CardContent className="p-6">
            <p className="text-xs text-muted-foreground mb-1">Total Spent</p>
            <p className="text-2xl font-heading font-bold text-foreground">$0.00</p>
            <p className="text-[10px] text-muted-foreground mt-1">All time</p>
          </CardContent>
        </Card>
      </div>

      <Card className="dash-card mb-6">
        <CardHeader><CardTitle className="text-sm">Deposit Methods</CardTitle></CardHeader>
        <CardContent>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              { icon: CreditCard, label: "Credit Card", desc: "Visa, Mastercard" },
              { icon: Bitcoin, label: "Crypto", desc: "BTC, ETH, USDT" },
              { icon: Wallet, label: "Local Payment", desc: "Bank transfer" },
            ].map((m) => (
              <button key={m.label} className="p-4 rounded-lg border border-border bg-muted/30 hover:border-primary/30 transition-colors text-left">
                <m.icon className="w-5 h-5 text-primary mb-2" />
                <p className="text-sm font-medium">{m.label}</p>
                <p className="text-[10px] text-muted-foreground">{m.desc}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="dash-card">
        <CardHeader><CardTitle className="text-sm">Transaction History</CardTitle></CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Wallet className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No transactions yet</p>
          </div>
        </CardContent>
      </Card>
    </DashboardLayout>
  );
}
