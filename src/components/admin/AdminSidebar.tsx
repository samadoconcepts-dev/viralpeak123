import { LifeBuoy, BarChart3, Users, ShoppingCart, Settings, LayoutDashboard, Moon, Sun, LogOut, Package, DollarSign, ArrowLeft, Shield, Server, Link2, Activity, Percent, FileSearch } from "lucide-react";
import { NavLink } from "@/components/NavLink";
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
  { title: "Support Inbox", url: "/admin/support", icon: LifeBuoy },
];

const contentNav = [
  { title: "Services", url: "/admin/services", icon: Package },
  { title: "Pricing Plans", url: "/admin/pricing", icon: DollarSign },
  { title: "Site Settings", url: "/admin/settings", icon: Settings },
];

const apiNav = [
  { title: "Providers", url: "/admin/providers", icon: Server },
  { title: "Service Mappings", url: "/admin/mappings", icon: Link2 },
  { title: "API Dashboard", url: "/admin/api", icon: Activity },
  { title: "Markup & Pricing", url: "/admin/markup", icon: Percent },
  { title: "Audit & Refunds", url: "/admin/audit", icon: FileSearch },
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
            className="hover:bg-white/5 text-slate-400 transition-colors"
            activeClassName="sidebar-nav-active !text-blue-400 font-medium"
          >
            <item.icon className="mr-2 h-4 w-4" />
            {!collapsed && <span>{item.title}</span>}
          </NavLink>
        </SidebarMenuButton>
      </SidebarMenuItem>
    ));

  return (
    <Sidebar collapsible="icon" className="admin-sidebar border-r border-white/[0.06]">
      <SidebarHeader className="p-3 border-b border-white/[0.06]">
        <a href="/admin" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
            <Zap className="w-4 h-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-sm text-white block">ViralPeak</span>
                <Shield className="w-3 h-3 text-blue-400" />
              </div>
              <span className="text-[10px] text-slate-500 font-medium">Administration</span>
            </div>
          )}
        </a>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-500 text-[10px] uppercase tracking-widest">{!collapsed && "Management"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(mainNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-500 text-[10px] uppercase tracking-widest">{!collapsed && "Content"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(contentNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-500 text-[10px] uppercase tracking-widest">{!collapsed && "API Engine"}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{renderItems(apiNav)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-2 space-y-1 border-t border-white/[0.06]">
        {!collapsed && user && (
          <div className="px-2 py-1.5 mb-1">
            <p className="text-xs font-medium text-slate-300 truncate">{user.user_metadata?.display_name || user.email}</p>
            <p className="text-[10px] text-slate-500 truncate">{user.email}</p>
          </div>
        )}
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-slate-400 hover:text-white hover:bg-white/5" asChild>
          <a href="/"><ArrowLeft className="h-4 w-4" />{!collapsed && <span>Back to Site</span>}</a>
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-slate-400 hover:text-white hover:bg-white/5" onClick={toggle}>
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {!collapsed && <span>Toggle theme</span>}
        </Button>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={signOut}>
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
