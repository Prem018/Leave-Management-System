import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./app-sidebar";

export function Layout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "17rem",
    "--sidebar-width-icon": "4.5rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-background overflow-hidden selection:bg-primary/20">
        <AppSidebar />
        <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden relative">
          
          {/* Subtle background glow effect */}
          <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/5 to-transparent pointer-events-none -z-10" />

          <header className="flex h-16 shrink-0 items-center justify-between px-6 border-b border-border/40 bg-background/80 backdrop-blur-md sticky top-0 z-40">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="hover-elevate bg-card border border-border/50 shadow-sm rounded-lg w-9 h-9" />
              <div className="h-4 w-[1px] bg-border hidden sm:block" />
              <h1 className="text-sm font-medium text-muted-foreground hidden sm:block tracking-wide">Leave Management System</h1>
            </div>
          </header>
          <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:px-12 z-0 relative">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
