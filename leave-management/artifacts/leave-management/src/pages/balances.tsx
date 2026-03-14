import { useState } from "react";
import { useGetMe, useListBalances, useUpdateBalance } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/page-transition";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Loader2, Edit2, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { LeaveBalance } from "@workspace/api-client-react";

export default function Balances() {
  const { data: user } = useGetMe();
  const isManager = user?.role === "manager";
  
  const { data: balances, isLoading } = useListBalances(
    !isManager ? { userId: user?.id } : undefined,
    { query: { enabled: !!user } }
  );

  const updateMutation = useUpdateBalance();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedBalance, setSelectedBalance] = useState<LeaveBalance | null>(null);
  const [newTotal, setNewTotal] = useState<string>("");

  const handleUpdate = () => {
    if (!selectedBalance || !newTotal) return;
    
    updateMutation.mutate({
      userId: selectedBalance.userId,
      data: { leaveType: selectedBalance.leaveType, totalDays: parseInt(newTotal, 10) }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/balances"] });
        toast({ title: "Balance Updated", description: "The leave balance has been updated." });
        setSelectedBalance(null);
        setNewTotal("");
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Update Failed", description: err.data?.error || "Could not update balance." });
      }
    });
  };

  return (
    <PageTransition>
      <div className="mb-8">
        <h1 className="text-3xl font-display font-bold text-foreground">Leave Balances</h1>
        <p className="text-muted-foreground mt-1">
          {isManager ? "Manage and view leave allowances for the entire team." : "View your remaining time off allowance."}
        </p>
      </div>

      <Dialog open={!!selectedBalance} onOpenChange={(open) => !open && setSelectedBalance(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display font-bold text-foreground">Edit Balance</DialogTitle>
            <DialogDescription>
              Update total allowed days for {selectedBalance?.userName}'s {selectedBalance?.leaveType} leave.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="p-4 bg-muted/30 rounded-xl border border-border/50 flex justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground">Current Total</p>
                <p className="font-semibold text-lg">{selectedBalance?.totalDays} days</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Used</p>
                <p className="font-semibold text-lg text-rose-600">{selectedBalance?.usedDays} days</p>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-semibold text-foreground">New Total Allowed Days</label>
              <Input 
                type="number" 
                min={selectedBalance?.usedDays || 0} 
                value={newTotal}
                onChange={(e) => setNewTotal(e.target.value)}
                className="bg-background border-border/50 text-lg h-12"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedBalance(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updateMutation.isPending || !newTotal}>
              {updateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isLoading ? (
        <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : isManager ? (
        <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="font-semibold text-foreground/80">Employee</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Leave Type</TableHead>
                  <TableHead className="font-semibold text-foreground/80 text-center">Total Allowed</TableHead>
                  <TableHead className="font-semibold text-foreground/80 text-center">Used</TableHead>
                  <TableHead className="font-semibold text-foreground/80 text-center">Remaining</TableHead>
                  <TableHead className="text-right font-semibold text-foreground/80">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {balances?.map((balance) => (
                  <TableRow key={balance.id} className="hover:bg-muted/20 transition-colors">
                    <TableCell className="font-semibold">{balance.userName}</TableCell>
                    <TableCell className="capitalize text-muted-foreground">{balance.leaveType}</TableCell>
                    <TableCell className="text-center font-medium">{balance.totalDays}</TableCell>
                    <TableCell className="text-center text-rose-600 font-medium">{balance.usedDays}</TableCell>
                    <TableCell className="text-center text-emerald-600 font-medium">{balance.remainingDays}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="hover-elevate hover:bg-primary/10 hover:text-primary"
                        onClick={() => {
                          setSelectedBalance(balance);
                          setNewTotal(balance.totalDays.toString());
                        }}
                      >
                        <Edit2 className="w-4 h-4 mr-2" /> Edit
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {balances?.map(balance => (
            <Card key={balance.id} className="border-border/50 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.03] to-transparent pointer-events-none" />
              <CardHeader>
                <CardTitle className="capitalize text-xl font-display">{balance.leaveType} Leave</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-end">
                  <div className="flex flex-col">
                    <span className="text-5xl font-display font-bold tracking-tight text-foreground">
                      {balance.remainingDays}
                    </span>
                    <span className="text-sm font-medium text-muted-foreground mt-1 uppercase tracking-wider">Days Available</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{balance.usedDays}</span> used</p>
                    <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">{balance.totalDays}</span> total</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
