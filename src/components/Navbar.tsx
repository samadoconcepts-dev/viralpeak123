import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Menu, X, Zap, Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";

const Navbar = () => {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border/50">
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <a href="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shadow-professional">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          <span className="font-heading text-lg font-bold text-foreground tracking-tight">BuzzPanel</span>
        </a>

        <div className="hidden md:flex items-center gap-1">
          {["Features", "Services", "Results"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60 transition-all"
            >
              {item}
            </a>
          ))}
          <a
            href="/pricing"
            className="px-3.5 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted/60 transition-all"
          >
            Pricing
          </a>
        </div>

        <div className="hidden md:flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 rounded-lg"
            onClick={toggle}
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          {user ? (
            <>
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={signOut}>
                Sign Out
              </Button>
              {isAdmin && (
                <Button size="sm" variant="outline" className="rounded-lg gap-1.5 border-primary/20 text-primary" asChild>
                  <a href="/admin">Admin</a>
                </Button>
              )}
              <Button size="sm" className="rounded-lg shadow-professional" asChild>
                <a href="/dashboard">Dashboard</a>
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="text-muted-foreground" asChild>
                <a href="/auth">Sign In</a>
              </Button>
              <Button size="sm" className="rounded-lg shadow-professional" asChild>
                <a href="/auth">Get Started</a>
              </Button>
            </>
          )}
        </div>

        <div className="flex md:hidden items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="w-9 h-9 rounded-lg"
            onClick={toggle}
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </Button>
          <button className="text-foreground p-1" onClick={() => setOpen(!open)}>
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
            className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border/50 overflow-hidden"
          >
            <div className="flex flex-col gap-1 p-4">
              {["Features", "Services", "Results"].map((item) => (
                <a key={item} href={`#${item.toLowerCase()}`} className="text-sm font-medium text-muted-foreground px-3 py-2.5 rounded-lg hover:bg-muted/60">
                  {item}
                </a>
              ))}
              <div className="flex gap-3 mt-3 pt-3 border-t border-border/50">
                {user ? (
                  <>
                    <Button variant="outline" size="sm" className="flex-1" onClick={signOut}>Sign Out</Button>
                    {isAdmin && <Button size="sm" variant="outline" className="flex-1 border-primary/20 text-primary" asChild><a href="/admin">Admin</a></Button>}
                    <Button size="sm" className="flex-1" asChild><a href="/dashboard">Dashboard</a></Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" size="sm" className="flex-1" asChild><a href="/auth">Sign In</a></Button>
                    <Button size="sm" className="flex-1" asChild><a href="/auth">Get Started</a></Button>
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
