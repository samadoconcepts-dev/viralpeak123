import { Button } from "@/components/ui/button";
import { ArrowLeft, Zap, Moon, Sun, LogOut, Shield } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";

interface PageHeaderProps {
  title: string;
}

const PageHeader = ({ title }: PageHeaderProps) => {
  const { dark, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();

  return (
    <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
      <div className="container mx-auto px-4 flex items-center justify-between h-14">
        <a
          href="/"
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Home
        </a>
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-primary-foreground" />
          </div>
          <span className="font-heading font-bold text-sm text-foreground tracking-tight">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2">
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
              <a href="/profile" className="text-xs text-muted-foreground hover:text-foreground font-medium hidden sm:inline truncate max-w-[120px] transition-colors">
                {user.user_metadata?.display_name || user.email}
              </a>
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={signOut} aria-label="Sign out">
                <LogOut className="w-4 h-4" aria-hidden="true" />
              </Button>
              {isAdmin && (
                <Button size="sm" variant="outline" className="rounded-lg gap-1.5 border-primary/20 text-primary" asChild>
                  <a href="/admin"><Shield className="w-3.5 h-3.5" /> Admin</a>
                </Button>
              )}
              <Button size="sm" className="rounded-lg shadow-professional" asChild>
                <a href="/dashboard">Dashboard</a>
              </Button>
            </>
          ) : (
            <Button size="sm" className="rounded-lg shadow-professional" asChild>
              <a href="/auth">Sign In</a>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default PageHeader;
