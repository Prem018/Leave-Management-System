import { useGetMe, useListBalances, useListLeaves } from "@workspace/api-client-react";
import { PageTransition } from "@/components/page-transition";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, CheckCircle2, XCircle, AlertCircle, PlaneTakeoff, Pill } from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { data: user } = useGetMe();
  const isManager = user?.role === "manager";

  // Employee queries
  const { data: myBalances } = useListBalances({ userId: user?.id }, { query: { enabled: !isManager && !!user } });
  const { data: myLeaves } = useListLeaves({ userId: user?.id }, { query: { enabled: !isManager && !!user } });

  // Manager queries
  const { data: allLeaves } = useListLeaves(undefined, { query: { enabled: isManager } });

  if (!user) return null;

  const StatusBadge = ({ status }: { status: string }) => {
    switch(status.toLowerCase()) {
      case 'approved': return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-200 shadow-none"><CheckCircle2 className="w-3 h-3 mr-1"/> Approved</Badge>;
      case 'rejected': return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-200 shadow-none"><XCircle className="w-3 h-3 mr-1"/> Rejected</Badge>;
      default: return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-200 shadow-none"><Clock className="w-3 h-3 mr-1"/> Pending</Badge>;
    }
  };

  const getLeaveIcon = (type: string) => {
    switch(type.toLowerCase()) {
      case 'vacation': return <PlaneTakeoff className="w-5 h-5 text-blue-500" />;
      case 'sick': return <Pill className="w-5 h-5 text-rose-500" />;
      default: return <AlertCircle className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <PageTransition className="space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight text-foreground">Welcome back, {user.name.split(' ')[0]}</h1>
        <p className="text-muted-foreground mt-1">Here is what's happening with your team today.</p>
      </div>

      {!isManager ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {myBalances?.map(balance => (
              <Card key={balance.id} className="overflow-hidden border-border/50 shadow-sm hover:shadow-md transition-shadow">
                <div className="h-1.5 w-full bg-primary" />
                <CardHeader className="pb-2">
                  <CardDescription className="uppercase tracking-wider font-semibold text-xs flex items-center gap-2">
                    {getLeaveIcon(balance.leaveType)} {balance.leaveType}
                  </CardDescription>
                  <CardTitle className="text-4xl font-display font-bold">{balance.remainingDays} <span className="text-sm font-normal text-muted-foreground">days left</span></CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="w-full bg-muted rounded-full h-2 mt-4 overflow-hidden">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-1000" 
                      style={{ width: `${(balance.usedDays / balance.totalDays) * 100}%` }} 
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">{balance.usedDays} days used of {balance.totalDays} total</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-semibold">Recent Requests</h2>
              <Button variant="outline" size="sm" asChild className="hover-elevate">
                <Link href="/my-leaves">View All</Link>
              </Button>
            </div>
            <Card className="border-border/50 shadow-sm">
              <div className="divide-y divide-border/50">
                {myLeaves?.slice(0, 5).map(leave => (
                  <div key={leave.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex flex-col gap-1">
                      <p className="font-semibold text-foreground capitalize">{leave.leaveType} Leave</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(leave.startDate), 'MMM d, yyyy')} - {format(new Date(leave.endDate), 'MMM d, yyyy')}
                      </p>
                    </div>
                    <StatusBadge status={leave.status} />
                  </div>
                )) || <div className="p-8 text-center text-muted-foreground">No recent requests</div>}
              </div>
            </Card>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="border-border/50 shadow-sm bg-gradient-to-br from-amber-50 to-background border-amber-100 dark:from-amber-950/20 dark:border-amber-900/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center dark:bg-amber-900 dark:text-amber-300">
                    <Clock className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Pending Approvals</p>
                    <h3 className="text-3xl font-display font-bold text-foreground">
                      {allLeaves?.filter(l => l.status === 'pending').length || 0}
                    </h3>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm bg-gradient-to-br from-emerald-50 to-background border-emerald-100 dark:from-emerald-950/20 dark:border-emerald-900/50">
              <CardContent className="p-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center dark:bg-emerald-900 dark:text-emerald-300">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Approved Leaves</p>
                    <h3 className="text-3xl font-display font-bold text-foreground">
                      {allLeaves?.filter(l => l.status === 'approved').length || 0}
                    </h3>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-display font-semibold">Action Required</h2>
              <Button variant="outline" size="sm" asChild className="hover-elevate">
                <Link href="/requests">Review All</Link>
              </Button>
            </div>
            <Card className="border-border/50 shadow-sm">
              <div className="divide-y divide-border/50">
                {allLeaves?.filter(l => l.status === 'pending').slice(0, 5).map(leave => (
                  <div key={leave.id} className="p-4 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div>
                      <p className="font-semibold text-foreground">{leave.userName}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {leave.leaveType} • {format(new Date(leave.startDate), 'MMM d')} - {format(new Date(leave.endDate), 'MMM d')}
                      </p>
                    </div>
                    <Button asChild size="sm" className="hover-elevate">
                      <Link href="/requests">Review</Link>
                    </Button>
                  </div>
                )) || <div className="p-8 text-center text-muted-foreground">No pending requests</div>}
                
                {allLeaves?.filter(l => l.status === 'pending').length === 0 && (
                   <div className="p-8 flex flex-col items-center justify-center text-center text-muted-foreground space-y-3">
                     <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                       <CheckCircle2 className="w-6 h-6 text-muted-foreground/50" />
                     </div>
                     <p>All caught up! No pending requests.</p>
                   </div>
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </PageTransition>
  );
}
