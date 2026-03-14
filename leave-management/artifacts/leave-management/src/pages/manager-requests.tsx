import { useState } from "react";
import { useListLeaves, useUpdateLeave } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/page-transition";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Loader2, Check, X, Inbox, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { LeaveRequest } from "@workspace/api-client-react";

export default function ManagerRequests() {
  const { data: leaves, isLoading } = useListLeaves();
  const updateMutation = useUpdateLeave();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [selectedLeave, setSelectedLeave] = useState<LeaveRequest | null>(null);
  const [action, setAction] = useState<"approved" | "rejected" | null>(null);
  const [comment, setComment] = useState("");

  const handleAction = () => {
    if (!selectedLeave || !action) return;
    
    updateMutation.mutate({
      id: selectedLeave.id,
      data: { status: action, managerComment: comment || null }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/leaves"] });
        queryClient.invalidateQueries({ queryKey: ["/api/balances"] });
        toast({ 
          title: "Request Updated", 
          description: `Leave request has been ${action}.` 
        });
        setSelectedLeave(null);
        setAction(null);
        setComment("");
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error", description: err.data?.error || "Failed to update request." });
      }
    });
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const colors: Record<string, string> = {
      pending: "bg-amber-100 text-amber-800 border-amber-200",
      approved: "bg-emerald-100 text-emerald-800 border-emerald-200",
      rejected: "bg-rose-100 text-rose-800 border-rose-200",
    };
    return <Badge variant="outline" className={`${colors[status.toLowerCase()]} font-medium shadow-sm`}>{status}</Badge>
  };

  return (
    <PageTransition>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">Review Requests</h1>
        <p className="text-muted-foreground mt-1">Manage team leave applications.</p>
      </div>

      <Dialog open={!!selectedLeave} onOpenChange={(open) => !open && setSelectedLeave(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold text-foreground">
              {action === 'approved' ? 'Approve' : 'Reject'} Leave Request
            </DialogTitle>
            <DialogDescription>
              Add an optional comment for {selectedLeave?.userName}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="p-4 bg-muted/30 rounded-xl border border-border/50 mb-4 space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Employee:</span>
                <span className="font-semibold text-sm">{selectedLeave?.userName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Type:</span>
                <span className="font-semibold text-sm capitalize">{selectedLeave?.leaveType}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-muted-foreground">Dates:</span>
                <span className="font-semibold text-sm">
                  {selectedLeave && format(new Date(selectedLeave.startDate), 'MMM d')} - {selectedLeave && format(new Date(selectedLeave.endDate), 'MMM d, yyyy')}
                </span>
              </div>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">Manager Comment (Optional)</label>
              <Textarea 
                placeholder="Reason for decision..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="bg-background border-border/50 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedLeave(null)}>Cancel</Button>
            <Button 
              className={action === 'approved' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-rose-600 hover:bg-rose-700 text-white'}
              onClick={handleAction}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Confirm {action === 'approved' ? 'Approval' : 'Rejection'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : leaves && leaves.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="font-semibold text-foreground/80">Employee</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Type</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Dates</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Reason</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Status</TableHead>
                  <TableHead className="text-right font-semibold text-foreground/80">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.map((leave) => (
                  <TableRow key={leave.id} className="hover:bg-muted/20 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-medium text-xs">
                          {leave.userName.split(' ').map(n=>n[0]).join('')}
                        </div>
                        <span className="font-semibold">{leave.userName}</span>
                      </div>
                    </TableCell>
                    <TableCell className="capitalize text-muted-foreground">{leave.leaveType}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm font-medium">
                      {format(new Date(leave.startDate), 'MMM d')} - {format(new Date(leave.endDate), 'MMM d')}
                    </TableCell>
                    <TableCell className="max-w-[150px] truncate text-muted-foreground text-sm" title={leave.reason}>
                      {leave.reason}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={leave.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      {leave.status === 'pending' ? (
                        <div className="flex justify-end gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-8 w-8 p-0 text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 hover-elevate"
                            onClick={() => { setSelectedLeave(leave); setAction('approved'); }}
                            title="Approve"
                          >
                            <Check className="w-4 h-4" />
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="h-8 w-8 p-0 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700 hover-elevate"
                            onClick={() => { setSelectedLeave(leave); setAction('rejected'); }}
                            title="Reject"
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">Reviewed by {leave.reviewedByName || 'Manager'}</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center mb-4">
              <Inbox className="w-8 h-8 text-primary/40" />
            </div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-1">No requests yet</h3>
            <p className="text-muted-foreground max-w-sm">The team hasn't submitted any leave requests.</p>
          </div>
        )}
      </Card>
    </PageTransition>
  );
}
