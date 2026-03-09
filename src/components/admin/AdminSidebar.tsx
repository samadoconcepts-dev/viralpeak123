import { BarChart3, Users, ShoppingCart, Settings, LayoutDashboard, Moon, Sun, LogOut, Package, DollarSign, Globe, ArrowLeft } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { useAuth } from "@/contexts/AuthContext";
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
import { Zap } from "lucide-react";

const mainNav = [
  { title: "Overview", url: "/admin", icon: LayoutDashboard },
  { title: "Users", url: "/admin/users", icon: Users },
  { title: "Orders", url: "/admin/orders", icon: ShoppingCart },
  { title: "Analytics", url: "/admin/analytics", icon: BarChart3 },
];

const contentNav = [
  { title: "Services", url: "/admin/services", icon: Package },
  { title: "Pricing Plans", url: "/admin/pricing", icon: DollarSign },
  { title: "Site Settings", url: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { dark, toggle } = useTheme();
  const { signOut, user } = useAuth();

  const renderItems = (items: typeof mainNav) =>
    items.map((item) => (
      <SidebarMenuItem key={item.title}>
        <SidebarMenuButton asChild>
          <NavLink
            to={item.url}
            end={item.url === "/admin"}
            className="hover:bg-muted/50"
            activeClassName="bg-primary/10 text-primary font-medium"
          >
            <item.icon className="mr-2 h-4 w-4" />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="p-3 border-b border-border/50">
        <a href="/admin" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div>
              <span className="font-heading font-bold text-sm text-foreground block">BuzzPanel</span>
              <span className="text-[10px] text-muted-foreground font-medium">Admin Panel</span>
            </div>
          )}
        </a>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>{!collapsed && "Management"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(mainNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel>{!collapsed && "Content"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(contentNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 space-y-1 border-t border-border/50">
        {!collapsed && user && (
          <div className="px-2 py-1.5 mb-1">
            <p className="text-xs font-medium text-foreground truncate">{user.user_metadata?.display_name || user.email}</p>
            <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
          </div>
        )}
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground" asChild>
          <a href="/"><ArrowLeft className="h-4 w-4" />{!collapsed && <span>Back to Site</span>}</a>
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2" onClick={toggle}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {!collapsed && <span>Toggle theme</span>}
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-destructive hover:text-destructive" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
