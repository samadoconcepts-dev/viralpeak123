import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0 admin-body">
          <header className="h-14 flex items-center border-b px-4 md:px-6 gap-3 sticky top-0 z-40 admin-header">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="h-5 w-px bg-border/40" />
            <div className="flex items-center gap-2.5 min-w-0">
              <Shield className="w-4 h-4 text-primary shrink-0" />
              <h1 className="font-heading font-bold text-base text-foreground truncate">{title}</h1>
              {description && (
                <span className="text-xs text-muted-foreground hidden md:block">— {description}</span>
              )}
            </div>
            <div className="ml-auto">
              <Badge className="text-[10px] font-bold tracking-wider uppercase bg-primary/15 text-primary border-primary/25 hover:bg-primary/20">
                Admin
              </Badge>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
}
