import { Zap } from "lucide-react";

const Footer = () => {
  return (
    <footer className="py-10 border-t border-border/60 bg-background">
      <div className="container mx-auto px-4">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">BuzzPanel</span>
          </div>
          <div className="flex gap-6 text-sm">
            {[
              { label: "Terms", href: "#" },
              { label: "Privacy", href: "#" },
              { label: "API", href: "/api-docs" },
              { label: "Pricing", href: "/pricing" },
              { label: "Support", href: "#" },
            ].map((item) => (
              <a key={item.label} href={item.href} className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                {item.label}
              </a>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">© 2025 BuzzPanel. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
