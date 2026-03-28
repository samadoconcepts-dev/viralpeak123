import { Zap } from "lucide-react";

const footerLinks = {
  Product: [
    { label: "Services", href: "/services" },
    { label: "Pricing", href: "/pricing" },
    { label: "API Docs", href: "/api-docs" },
  ],
  Company: [
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
    { label: "Help & FAQ", href: "/help" },
  ],
  Legal: [
    { label: "Privacy Policy", href: "/privacy" },
    { label: "Terms & Conditions", href: "/terms" },
  ],
};

const Footer = () => {
  return (
    <footer className="py-10 border-t border-border bg-card">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 mb-8">
          {/* Logo col */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-6 h-6 rounded-md gradient-primary flex items-center justify-center">
                <Zap className="w-3 h-3 text-primary-foreground" />
              </div>
              <span className="font-heading font-bold text-sm text-foreground tracking-tight">ViralPeak</span>
            </div>
            <p className="text-[10px] text-muted-foreground leading-relaxed">
              AI-powered social growth platform trusted by 140K+ users worldwide.
            </p>
          </div>

          {Object.entries(footerLinks).map(([heading, links]) => (
            <div key={heading}>
              <p className="text-[10px] font-semibold text-foreground uppercase tracking-wider mb-3">{heading}</p>
              <div className="flex flex-col gap-2">
                {links.map((item) => (
                  <a
                    key={item.label}
                    href={item.href}
                    className="text-xs text-muted-foreground hover:text-primary transition-colors font-medium"
                  >
                    {item.label}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="pt-6 border-t border-border">
          <p className="text-[10px] text-muted-foreground">© 2025 ViralPeak. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
