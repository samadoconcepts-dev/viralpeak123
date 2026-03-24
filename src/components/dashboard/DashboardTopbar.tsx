import { Bell, Moon, Sun, Wallet, ChevronDown, CheckCheck, ShoppingCart, CreditCard, Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
import { useAdmin } from "@/hooks/use-admin";
import { useWallet } from "@/contexts/WalletContext";
import { useNotifications, Notification } from "@/contexts/NotificationsContext";
import { formatNaira } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DashboardTopbarProps {
  title?: string;
}

const notifIcon: Record<string, React.ReactNode> = {
  order: <ShoppingCart className="w-3 h-3 text-primary" />,
  wallet: <CreditCard className="w-3 h-3 text-success" />,
  system: <Info className="w-3 h-3 text-info" />,
};

export default function DashboardTopbar({ title }: DashboardTopbarProps) {
  const { dark, toggle } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin } = useAdmin();
  const { balance } = useWallet();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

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
        <a href="/dashboard/wallet" className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-muted border border-border hover:border-primary/30 transition-colors">
          <Wallet className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-semibold text-foreground">{formatNaira(balance)}</span>
        </a>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="w-8 h-8 relative">
              <Bell className="w-4 h-4 text-muted-foreground" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-primary text-primary-foreground text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <div className="flex items-center justify-between px-3 py-2">
              <p className="text-xs font-semibold">Notifications</p>
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-[10px] text-primary hover:underline flex items-center gap-1">
                  <CheckCheck className="w-3 h-3" /> Mark all read
                </button>
              )}
            </div>
            <DropdownMenuSeparator />
            <ScrollArea className="max-h-64">
              {notifications.length === 0 ? (
                <div className="text-center py-6">
                  <Bell className="w-5 h-5 text-muted-foreground/30 mx-auto mb-1" />
                  <p className="text-[11px] text-muted-foreground">No notifications yet</p>
                </div>
              ) : (
                notifications.slice(0, 20).map((n) => (
                  <button
                    key={n.id}
                    onClick={() => markRead(n.id)}
                    className={`w-full text-left px-3 py-2.5 hover:bg-muted/50 transition-colors flex gap-2.5 ${!n.read ? "bg-primary/5" : ""}`}
                  >
                    <div className="w-6 h-6 rounded-md bg-muted flex items-center justify-center shrink-0 mt-0.5">
                      {notifIcon[n.type]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium truncate">{n.title}</p>
                      <p className="text-[10px] text-muted-foreground truncate">{n.message}</p>
                      <p className="text-[9px] text-muted-foreground/60 mt-0.5">
                        {n.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                    {!n.read && <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />}
                  </button>
                ))
              )}
            </ScrollArea>
          </DropdownMenuContent>
        </DropdownMenu>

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
