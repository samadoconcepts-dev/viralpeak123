import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Zap, Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";

const navLinks = [
  { label: "Features", href: "#features" },
  { label: "Services", href: "#services" },
  { label: "Pricing", href: "/pricing" },
  { label: "API", href: "/api-docs" },
];

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-[hsl(var(--surface-dark)/0.92)] backdrop-blur-2xl">
      <div className="container mx-auto flex items-center justify-between h-14 px-4">
        {/* Logo */}
        <a href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-heading text-base font-bold text-surface-dark-foreground tracking-tight">
            BuzzPanel
          </span>
        </a>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-0.5">
          {navLinks.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="px-3 py-1.5 text-[13px] font-medium text-[hsl(var(--sidebar-foreground))] hover:text-foreground rounded-md hover:bg-[hsl(var(--sidebar-accent))] transition-all"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden md:flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-8 h-8 rounded-md text-[hsl(var(--sidebar-foreground))] hover:text-foreground"
            onClick={toggle}
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>
          {user ? (
            <>
              <Button variant="ghost" size="sm" className="text-[hsl(var(--sidebar-foreground))] text-xs" onClick={signOut}>
                Sign Out
              </Button>
              {isAdmin && (
                <Button size="sm" variant="outline" className="rounded-md text-xs gap-1.5 border-primary/30 text-primary" asChild>
                  <a href="/admin">Admin</a>
                </Button>
              )}
              <Button size="sm" className="rounded-md text-xs font-semibold" asChild>
                <a href="/dashboard">Dashboard</a>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="text-[hsl(var(--sidebar-foreground))] text-xs" asChild>
                <a href="/auth">Sign In</a>
              </Button>
              <Button size="sm" className="rounded-md text-xs font-semibold gradient-primary text-primary-foreground border-0" asChild>
                <a href="/auth">Get Started</a>
              </Button>
            </>
          )}
        </div>

        {/* Mobile */}
        <div className="flex md:hidden items-center gap-1">
          <Button variant="ghost" size="icon" className="w-8 h-8 text-[hsl(var(--sidebar-foreground))]" onClick={toggle}>
            {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
          </Button>
          <button className="text-[hsl(var(--surface-dark-foreground))] p-1" onClick={() => setOpen(!open)}>
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-[hsl(var(--surface-dark))] border-b border-border/40 overflow-hidden"
          >
            <div className="flex flex-col gap-1 p-4">
              {navLinks.map((item) => (
                <a key={item.label} href={item.href} className="text-sm font-medium text-[hsl(var(--sidebar-foreground))] px-3 py-2.5 rounded-md hover:bg-[hsl(var(--sidebar-accent))]">
                  {item.label}
                </a>
              ))}
              <div className="flex gap-3 mt-3 pt-3 border-t border-border/30">
                {user ? (
                  <>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" onClick={signOut}>Sign Out</Button>
                    {isAdmin && <Button size="sm" variant="outline" className="flex-1 text-xs border-primary/30 text-primary" asChild><a href="/admin">Admin</a></Button>}
                    <Button size="sm" className="flex-1 text-xs" asChild><a href="/dashboard">Dashboard</a></Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" size="sm" className="flex-1 text-xs" asChild><a href="/auth">Sign In</a></Button>
                    <Button size="sm" className="flex-1 text-xs gradient-primary text-primary-foreground border-0" asChild><a href="/auth">Get Started</a></Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
