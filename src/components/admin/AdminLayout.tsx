import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "./AdminSidebar";
import { Badge } from "@/components/ui/badge";

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description?: string;
}

export default function AdminLayout({ children, title, description }: AdminLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center border-b border-border/50 bg-card/70 backdrop-blur-xl px-4 md:px-6 gap-3 sticky top-0 z-40">
            <SidebarTrigger />
            <div className="flex items-center gap-3 min-w-0">
              <h1 className="font-heading font-bold text-base text-foreground truncate">{title}</h1>
              {description && (
                <span className="text-xs text-muted-foreground hidden md:block">{description}</span>
              )}
            </div>
            <div className="ml-auto">
              <Badge variant="outline" className="text-[10px] font-semibold border-primary/20 text-primary">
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
