import { Bell, Moon, Sun, Wallet, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface DashboardTopbarProps {
  title?: string;
}

export default function DashboardTopbar({ title }: DashboardTopbarProps) {
  const { dark, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();

  const initials = (user?.user_metadata?.display_name || user?.email || "U")
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-14 flex items-center border-b border-border bg-card/80 backdrop-blur-lg px-4 gap-3 sticky top-0 z-40">
      <SidebarTrigger className="text-muted-foreground hover:text-foreground" />

      {title && (
        <>
          <div className="h-5 w-px bg-border" />
          <h1 className="font-heading font-semibold text-sm text-foreground truncate">{title}</h1>
        </>
      )}

      <div className="ml-auto flex items-center gap-2">
        {/* Wallet balance */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted border border-border">
          <Wallet className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground">$0.00</span>
        </div>

        {/* Notifications */}
        <Button variant="ghost" size="icon" className="w-8 h-8 relative">
          <Bell className="w-4 h-4 text-muted-foreground" />
          <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full" />
        </Button>

        {/* Theme toggle */}
        <Button variant="ghost" size="icon" className="w-8 h-8" onClick={toggle}>
          {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </Button>

        {/* User dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 gap-2 px-2">
              <Avatar className="w-6 h-6">
                <AvatarFallback className="bg-primary/15 text-primary text-[10px] font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <ChevronDown className="w-3 h-3 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <div className="px-2 py-1.5">
              <p className="text-xs font-medium truncate">{user?.user_metadata?.display_name || "User"}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user?.email}</p>
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <a href="/profile">Profile</a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href="/dashboard/settings">Settings</a>
            </DropdownMenuItem>
            {isAdmin && (
              <DropdownMenuItem asChild>
                <a href="/admin">Admin Panel</a>
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="text-destructive">
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
