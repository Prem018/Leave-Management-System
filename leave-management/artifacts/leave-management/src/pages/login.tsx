import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useLogin } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CalendarDays, Loader2, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const loginMutation = useLogin();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    loginMutation.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        toast({ title: "Welcome back!", description: "Successfully logged in." });
        setLocation("/dashboard");
      },
      onError: (error) => {
        toast({ 
          variant: "destructive", 
          title: "Login failed", 
          description: error.data?.error || "Invalid credentials. Please try again." 
        });
      }
    });
  };

  const demoAccounts = [
    { label: "Manager", email: "manager@company.com", pass: "password123" },
    { label: "Employee", email: "alice@company.com", pass: "password123" }
  ];

  return (
    <div className="min-h-screen w-full flex bg-background selection:bg-primary/20">
      {/* Left Side - Visual/Branding */}
      <div className="hidden lg:flex flex-1 relative overflow-hidden bg-primary items-center justify-center p-12">
        <img 
          src={`${import.meta.env.BASE_URL}images/login-hero.png`}
          alt="Abstract corporate background" 
          className="absolute inset-0 w-full h-full object-cover opacity-80 mix-blend-overlay"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-primary/90 via-primary/50 to-transparent" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative z-10 max-w-lg"
        >
          <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center shadow-2xl mb-8">
            <CalendarDays className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-display font-bold text-white leading-tight mb-6">
            Streamline your team's time off.
          </h1>
          <p className="text-lg text-primary-foreground/80 leading-relaxed font-light">
            A modern, frictionless experience for requesting, tracking, and approving leave. Built for professional teams.
          </p>
        </motion.div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-12 lg:px-24 xl:px-32 relative">
        <div className="absolute top-8 left-8 lg:hidden flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <CalendarDays className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg">LeaveFlow</span>
        </div>

        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-sm mx-auto"
        >
          <div className="mb-8">
            <h2 className="text-3xl font-display font-bold text-foreground mb-2 tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground">Sign in to your account to continue</p>
          </div>

          <Card className="border-border/50 shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
            <CardContent className="pt-6">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground/80 font-medium">Work Email</FormLabel>
                        <FormControl>
                          <Input placeholder="name@company.com" className="h-12 px-4 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-foreground/80 font-medium">Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" className="h-12 px-4 rounded-xl bg-background border-border/50 focus-visible:ring-primary/20" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button 
                    type="submit" 
                    className="w-full h-12 rounded-xl text-base font-semibold shadow-lg shadow-primary/20 hover-elevate active-elevate-2 mt-4" 
                    disabled={loginMutation.isPending}
                  >
                    {loginMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>Sign In <ArrowRight className="w-4 h-4 ml-2" /></>
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <div className="mt-8 text-center">
            <p className="text-sm text-muted-foreground mb-4 font-medium">Demo Accounts for Testing</p>
            <div className="flex flex-wrap justify-center gap-3">
              {demoAccounts.map(acc => (
                <Button 
                  key={acc.email} 
                  variant="outline" 
                  size="sm"
                  className="rounded-full bg-background hover:bg-muted text-xs hover-elevate border-border/60"
                  onClick={() => {
                    form.setValue("email", acc.email);
                    form.setValue("password", acc.pass);
                  }}
                >
                  {acc.label}
                </Button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
