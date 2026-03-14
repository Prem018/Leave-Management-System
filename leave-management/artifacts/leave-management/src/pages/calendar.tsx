import { useListLeaves } from "@workspace/api-client-react";
import { PageTransition } from "@/components/page-transition";
import { Card } from "@/components/ui/card";
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, isSameDay, isWithinInterval, addMonths, subMonths } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function TeamCalendar() {
  const { data: leaves, isLoading } = useListLeaves({ status: "approved" });
  const [currentDate, setCurrentDate] = useState(new Date());

  const daysInMonth = eachDayOfInterval({
    start: startOfMonth(currentDate),
    end: endOfMonth(currentDate),
  });

  const startingDayIndex = getDay(startOfMonth(currentDate));
  const today = new Date();

  return (
    <PageTransition>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-foreground">Team Calendar</h1>
          <p className="text-muted-foreground mt-1">Overview of approved team leaves.</p>
        </div>
        
        <div className="flex items-center gap-2 bg-card p-1 rounded-xl shadow-sm border border-border/50">
          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))} className="h-8 w-8 hover-elevate">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="w-36 text-center font-semibold font-display tracking-tight text-foreground">
            {format(currentDate, "MMMM yyyy")}
          </div>
          <Button variant="ghost" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))} className="h-8 w-8 hover-elevate">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="h-[600px] flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="flex flex-col h-[700px]">
            {/* Days Header */}
            <div className="grid grid-cols-7 border-b border-border/60 bg-muted/30">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="py-3 text-center text-xs font-bold text-muted-foreground tracking-wider uppercase">
                  {day}
                </div>
              ))}
            </div>
            
            {/* Calendar Grid */}
            <div className="grid grid-cols-7 flex-1 auto-rows-fr bg-border/20 gap-[1px]">
              {/* Empty padding cells */}
              {Array.from({ length: startingDayIndex }).map((_, index) => (
                <div key={`empty-${index}`} className="bg-card/50" />
              ))}
              
              {/* Actual days */}
              {daysInMonth.map((day) => {
                const isToday = isSameDay(day, today);
                
                const leavesOnDay = leaves?.filter(l => {
                  const start = new Date(l.startDate);
                  // Reset hours to 0 to ensure full day matching
                  start.setHours(0,0,0,0);
                  const end = new Date(l.endDate);
                  end.setHours(23,59,59,999);
                  return day >= start && day <= end;
                }) || [];

                return (
                  <div 
                    key={day.toString()} 
                    className={cn(
                      "bg-card p-2 md:p-3 relative group transition-colors overflow-y-auto custom-scrollbar",
                      isToday && "bg-primary/[0.02]"
                    )}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <span className={cn(
                        "text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full transition-colors",
                        isToday ? "bg-primary text-primary-foreground shadow-sm shadow-primary/30" : "text-muted-foreground group-hover:text-foreground"
                      )}>
                        {format(day, "d")}
                      </span>
                    </div>
                    
                    <div className="flex flex-col gap-1.5">
                      {leavesOnDay.map((leave, i) => (
                        <div 
                          key={`${leave.id}-${i}`} 
                          className={cn(
                            "text-[11px] px-2 py-1 rounded-md font-medium truncate shadow-sm border",
                            leave.leaveType === 'vacation' ? "bg-blue-100/80 text-blue-800 border-blue-200/50" :
                            leave.leaveType === 'sick' ? "bg-rose-100/80 text-rose-800 border-rose-200/50" :
                            "bg-slate-100 text-slate-800 border-slate-200"
                          )}
                          title={`${leave.userName} - ${leave.leaveType}`}
                        >
                          {leave.userName.split(' ')[0]}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              
              {/* Fill remaining grid cells to keep layout stable */}
              {Array.from({ length: (42 - (startingDayIndex + daysInMonth.length)) % 7 }).map((_, index) => (
                <div key={`end-empty-${index}`} className="bg-card/50" />
              ))}
            </div>
          </div>
        )}
      </Card>
      
      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
      `}</style>
    </PageTransition>
  );
}
