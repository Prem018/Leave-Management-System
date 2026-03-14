import { useLocation, Link } from "wouter";
import { 
  LayoutDashboard, 
  CalendarDays, 
  FileText, 
  CheckSquare, 
  Users,
  LogOut
} from "lucide-react";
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
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useGetMe, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export function AppSidebar() {
  const [location, setLocation] = useLocation();
  const { data: user } = useGetMe();
  const logoutMutation = useLogout();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  if (!user) return null;

  const isManager = user.role === "manager";

  const navItems = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    ...(!isManager ? [
      { title: "My Leaves", url: "/my-leaves", icon: FileText }
    ] : []),
    ...(isManager ? [
      { title: "Review Requests", url: "/requests", icon: CheckSquare },
      { title: "Team Balances", url: "/balances", icon: Users }
    ] : [
      { title: "My Balances", url: "/balances", icon: Users }
    ]),
    { title: "Team Calendar", url: "/calendar", icon: CalendarDays },
  ];

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setLocation("/login");
        toast({ title: "Logged out successfully" });
      }
    });
  };

  const initials = user.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

  return (
    <Sidebar className="border-r border-border/50 shadow-sm bg-card">
      <SidebarContent>
        <div className="p-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center shadow-md shadow-primary/20">
              <CalendarDays className="w-4 h-4 text-primary-foreground" />
            </div>
            <h2 className="text-lg font-bold font-display tracking-tight text-foreground">LeaveFlow</h2>
          </div>
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs uppercase tracking-wider font-semibold text-muted-foreground/70 mb-2 px-6">Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-3 gap-1">
              {navItems.map((item) => {
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive} 
                      className={`h-10 rounded-xl transition-all duration-200 ${isActive ? 'bg-primary/10 text-primary font-medium shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                    >
                      <Link href={item.url} className="flex items-center gap-3 px-3">
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="p-4 border-t border-border/50 bg-muted/20">
        <div className="flex items-center gap-3 p-2 bg-card rounded-xl shadow-sm border border-border/50">
          <Avatar className="w-10 h-10 border-2 border-background shadow-sm">
            <AvatarFallback className="bg-primary/10 text-primary font-medium text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
            <p className="text-xs text-muted-foreground capitalize tracking-wide">{user.role}</p>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={handleLogout} 
            disabled={logoutMutation.isPending}
            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg h-8 w-8 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
