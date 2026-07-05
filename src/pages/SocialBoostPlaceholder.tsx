import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";

interface Props {
  title: string;
  subtitle: string;
  description: string;
  status: "coming-soon" | "beta" | "live";
  providerNote?: string;
  features?: string[];
  icon?: React.ReactNode;
}

export default function SocialBoostPlaceholder({
  title,
  subtitle,
  description,
  status,
  providerNote,
  features = [],
  icon,
}: Props) {
  const navigate = useNavigate();

  const statusMeta: Record<Props["status"], { label: string; className: string }> = {
    "coming-soon": {
      label: "Coming Soon",
      className: "bg-muted text-muted-foreground border-border",
    },
    beta: {
      label: "Beta",
      className: "bg-primary/15 text-primary border-primary/25",
    },
    live: {
      label: "Live",
      className: "bg-success/15 text-success border-success/25",
    },
  };

  return (
    <DashboardLayout title={title}>
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <span className="inline-block text-[10px] sm:text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-2">
            Social Boost
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-2 max-w-md mx-auto px-4">
            {subtitle}
          </p>
        </div>

        <Card className="dash-card overflow-hidden">
          <CardContent className="p-6 sm:p-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0">
                {icon ?? <Sparkles className="w-5 h-5" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h3 className="font-heading font-semibold text-lg text-foreground">
                    {title}
                  </h3>
                  <Badge variant="outline" className={statusMeta[status].className}>
                    {statusMeta[status].label}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground break-words">{description}</p>
              </div>
            </div>

            {features.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-6">
                {features.map((f) => (
                  <div
                    key={f}
                    className="flex items-center gap-2 text-xs sm:text-sm text-foreground/80 bg-muted/40 border border-border rounded-lg px-3 py-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                    <span className="truncate">{f}</span>
                  </div>
                ))}
              </div>
            )}

            {providerNote && (
              <div className="rounded-lg border border-border bg-muted/30 p-3 text-[11px] sm:text-xs text-muted-foreground mb-6">
                {providerNote}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => navigate("/dashboard/services")}>
                Back to Services
              </Button>
              <Button size="sm" onClick={() => navigate("/contact")} className="gap-1">
                Request Early Access <ArrowRight className="w-3 h-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
