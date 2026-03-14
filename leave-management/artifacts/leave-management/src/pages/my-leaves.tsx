import { useState } from "react";
import { useGetMe, useListLeaves, useCreateLeave } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { PageTransition } from "@/components/page-transition";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Plus, Loader2, Calendar, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";

const createLeaveSchema = z.object({
  leaveType: z.string().min(1, "Please select a leave type"),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  reason: z.string().min(5, "Please provide a detailed reason"),
}).refine(data => new Date(data.startDate) <= new Date(data.endDate), { 
  message: "End date cannot be before start date", 
  path: ["endDate"] 
});

export default function MyLeaves() {
  const { data: user } = useGetMe();
  const { data: leaves, isLoading } = useListLeaves({ userId: user?.id }, { query: { enabled: !!user } });
  const createMutation = useCreateLeave();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<z.infer<typeof createLeaveSchema>>({
    resolver: zodResolver(createLeaveSchema),
    defaultValues: { leaveType: "", startDate: "", endDate: "", reason: "" },
  });

  const onSubmit = (data: z.infer<typeof createLeaveSchema>) => {
    createMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/leaves"] });
        queryClient.invalidateQueries({ queryKey: ["/api/balances"] });
        toast({ title: "Success", description: "Leave request submitted successfully." });
        setIsOpen(false);
        form.reset();
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Error", description: err.data?.error || "Failed to submit request." });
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">My Leaves</h1>
          <p className="text-muted-foreground mt-1">Manage and track your time off requests.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="hover-elevate active-elevate-2 shadow-md shadow-primary/20">
              <Plus className="w-4 h-4 mr-2" /> New Request
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] border-border/50 shadow-xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display font-bold">Request Time Off</DialogTitle>
              <DialogDescription>
                Fill out the details below to submit a new leave request to your manager.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
                <FormField
                  control={form.control}
                  name="leaveType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Leave Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-background border-border/50">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="vacation">Vacation</SelectItem>
                          <SelectItem value="sick">Sick Leave</SelectItem>
                          <SelectItem value="personal">Personal Leave</SelectItem>
                          <SelectItem value="emergency">Emergency</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" className="bg-background border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-semibold">End Date</FormLabel>
                        <FormControl>
                          <Input type="date" className="bg-background border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-semibold">Reason</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Provide additional details for your manager..." 
                          className="resize-none min-h-[100px] bg-background border-border/50" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="pt-4 flex justify-end gap-2">
                  <Button variant="outline" type="button" onClick={() => setIsOpen(false)} className="hover-elevate">Cancel</Button>
                  <Button type="submit" disabled={createMutation.isPending} className="hover-elevate shadow-md">
                    {createMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Submit Request
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : leaves && leaves.length > 0 ? (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="font-semibold text-foreground/80">Type</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Duration</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Reason</TableHead>
                  <TableHead className="font-semibold text-foreground/80">Status</TableHead>
                  <TableHead className="font-semibold text-foreground/80 text-right">Submitted</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leaves.map((leave) => (
                  <TableRow key={leave.id} className="hover:bg-muted/20 transition-colors group">
                    <TableCell className="font-medium capitalize flex items-center gap-2">
                      {leave.leaveType}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="flex items-center text-muted-foreground text-sm">
                        <Calendar className="w-3.5 h-3.5 mr-1.5 opacity-70" />
                        {format(new Date(leave.startDate), 'MMM d, yyyy')} 
                        <span className="mx-1 text-border/80">→</span> 
                        {format(new Date(leave.endDate), 'MMM d, yyyy')}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate text-muted-foreground text-sm" title={leave.reason}>
                      {leave.reason}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={leave.status} />
                    </TableCell>
                    <TableCell className="text-right text-sm text-muted-foreground">
                      {format(new Date(leave.createdAt), 'MMM d, yyyy')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="p-16 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 rounded-full bg-primary/5 flex items-center justify-center mb-4">
              <FileText className="w-8 h-8 text-primary/40" />
            </div>
            <h3 className="text-lg font-display font-semibold text-foreground mb-1">No requests found</h3>
            <p className="text-muted-foreground max-w-sm">You haven't submitted any leave requests yet. Click the button above to request time off.</p>
          </div>
        )}
      </Card>
    </PageTransition>
  );
}
