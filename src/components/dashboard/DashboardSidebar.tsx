import {
  LayoutDashboard,
  ShoppingCart,
  Layers,
  BarChart3,
  Wallet,
  Users,
  Code,
  Settings,
  Zap,
  LogOut,
  Phone,
  CalendarClock,
  KeyRound,
  Globe,
  Mail,
  ChevronDown,
} from "lucide-react";
import Logo from "@/components/Logo";
import { NavLink } from "@/components/NavLink";
import { useAuth } from "@/contexts/AuthContext";
import { useLocation } from "react-router-dom";
import { useState } from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

const mainNav = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
  { title: "Orders", url: "/dashboard/orders", icon: ShoppingCart },
];

const analyticsNav = [
  { title: "Analytics", url: "/dashboard/analytics", icon: BarChart3 },
];

const socialBoostNav = [
  { title: "Social Media", url: "/dashboard/services", icon: Layers },
  { title: "Virtual Numbers", url: "/dashboard/social-boost/virtual-numbers", icon: Phone },
  { title: "Long-Term Numbers", url: "/dashboard/social-boost/long-term-numbers", icon: CalendarClock },
  { title: "OTP Numbers", url: "/dashboard/social-boost/otp-numbers", icon: KeyRound },
  { title: "eSIM Marketplace", url: "/dashboard/social-boost/esim", icon: Globe },
  { title: "Temporary Email", url: "/dashboard/social-boost/temp-email", icon: Mail },
];

const financeNav = [
  { title: "Wallet", url: "/dashboard/wallet", icon: Wallet },
  { title: "Affiliate", url: "/dashboard/affiliate", icon: Users },
];

const devNav = [
  { title: "API", url: "/dashboard/api", icon: Code },
  { title: "Settings", url: "/dashboard/settings", icon: Settings },
];

export function DashboardSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { signOut, user } = useAuth();
  const location = useLocation();
  const socialBoostActive = socialBoostNav.some((i) =>
    i.url === "/dashboard/services"
      ? location.pathname === "/dashboard/services"
      : location.pathname.startsWith(i.url)
  );
  const [socialBoostOpen, setSocialBoostOpen] = useState(socialBoostActive);

  const renderItems = (items: typeof mainNav) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild>
          <NavLink
            to={item.url}
            end={item.url === "/dashboard"}
            className="text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            activeClassName="!bg-sidebar-accent !text-primary font-semibold"
          >
            <item.icon className="mr-2 h-4 w-4 shrink-0" />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon" className="bg-sidebar border-r border-sidebar-border">
      <SidebarHeader className={`border-b border-sidebar-border ${collapsed ? "p-2" : "px-3 py-3"}`}>
        <a
          href="/"
          className={`flex items-center ${collapsed ? "justify-center" : ""}`}
          aria-label="ViralPeak home"
        >
          {collapsed ? (
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-primary-foreground" />
            </div>
          ) : (
            <Logo className="h-9 w-auto max-w-full" />
          )}
        </a>
      </SidebarHeader>

      <SidebarContent className="py-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-[10px] uppercase tracking-widest px-3">
            {!collapsed && "Main"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(mainNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-[10px] uppercase tracking-widest px-3">
            {!collapsed && "Social Boost"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {collapsed ? (
                renderItems(socialBoostNav)
              ) : (
                <>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      onClick={() => setSocialBoostOpen((v) => !v)}
                      className={`text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors ${
                        socialBoostActive ? "text-primary font-semibold" : ""
                      }`}
                    >
                      <Layers className="mr-2 h-4 w-4 shrink-0" />
                      <span className="flex-1 text-left">Social Boost</span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 transition-transform ${socialBoostOpen ? "rotate-180" : ""}`}
                      />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  {socialBoostOpen &&
                    socialBoostNav.map((item) => (
                      <SidebarMenuItem key={item.title}>
                        <SidebarMenuButton asChild size="sm">
                          <NavLink
                            to={item.url}
                            end={item.url === "/dashboard/services"}
                            className="pl-8 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                            activeClassName="!bg-sidebar-accent !text-primary font-semibold"
                          >
                            <item.icon className="mr-2 h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{item.title}</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                </>
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(analyticsNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-[10px] uppercase tracking-widest px-3">
            {!collapsed && "Finance"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(financeNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 text-[10px] uppercase tracking-widest px-3">
            {!collapsed && "Developer"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(devNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-2 space-y-1 border-t border-sidebar-border">
        {!collapsed && user && (
          <div className="px-2 py-1.5 mb-1">
            <p className="text-xs font-medium text-sidebar-accent-foreground truncate">
              {user.user_metadata?.display_name || user.email}
            </p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate">{user.email}</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 text-sidebar-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={signOut}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
