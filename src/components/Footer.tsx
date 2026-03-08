import { Zap } from "lucide-react";

const footerLinks = [
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "Help & FAQ", href: "/help" },
  { label: "Privacy Policy", href: "#" },
  { label: "Terms & Conditions", href: "#" },
  { label: "API Docs", href: "/api-docs" },
  { label: "Pricing", href: "/pricing" },
  { label: "Services", href: "/services" },
];

const Footer = () => {
  return (
    <footer className="py-12 border-t border-border/60 bg-card dark:bg-surface-dark">
      <div className="container mx-auto px-4">
        <div className="flex flex-col gap-8">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground dark:text-surface-dark-foreground tracking-tight">BuzzPanel</span>
          </div>

          {/* Links grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-12 gap-y-3">
            {footerLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="text-sm text-muted-foreground dark:text-surface-dark-foreground/60 hover:text-foreground dark:hover:text-surface-dark-foreground transition-colors font-medium"
              >
                {item.label}
              </a>
            ))}
          </div>

          {/* Copyright */}
          <div className="pt-6 border-t border-border/40">
            <p className="text-xs text-muted-foreground dark:text-surface-dark-foreground/40">© 2025 BuzzPanel. All rights reserved.</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
