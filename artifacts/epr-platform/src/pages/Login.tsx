import { useState } from "react";
import { useLocation } from "wouter";
import { Building2, Lock, User, ArrowRight, Globe } from "lucide-react";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import type { User as UserType } from "@workspace/api-client-react";

function getHomeRouteForUser(user: UserType): string {
  if (user.role === "super_admin") return "/dashboard";
  if (user.role === "student" || user.role === "parent") return "/portal";
  if (user.institutionId) return `/institutions/${user.institutionId}`;
  return "/dashboard";
}

export default function Login() {
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const login = useLogin();
  const { refetch } = useAuth();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login.mutate({ data: { username, password } }, {
      onSuccess: async (data) => {
        await refetch();
        const user = (data as { user: UserType }).user;
        setLocation(getHomeRouteForUser(user));
      },
      onError: () => {
        toast({ title: "Login failed", description: "Invalid username or password", variant: "destructive" });
      }
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex flex-col items-center justify-center p-4">
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGRlZnM+PHBhdHRlcm4gaWQ9ImdyaWQiIHdpZHRoPSI0MCIgaGVpZ2h0PSI0MCIgcGF0dGVyblVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHBhdGggZD0iTSAwIDEwIEwgNDAgMTAgTSAxMCAwIEwgMTAgNDAgTSAwIDIwIEwgNDAgMjAgTSAyMCAwIEwgMjAgNDAgTSAwIDMwIEwgNDAgMzAgTSAzMCAwIEwgMzAgNDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzFlM2E1ZiIgb3BhY2l0eT0iMC4zIiBzdHJva2Utd2lkdGg9IjEiLz48L3BhdHRlcm4+PC9kZWZzPjxyZWN0IHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIGZpbGw9InVybCgjZ3JpZCkiLz48L3N2Zz4=')] opacity-40 pointer-events-none" />

      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 mb-4">
            <Building2 size={28} className="text-cyan-400" />
          </div>
          <h1 className="text-3xl font-bold text-white">InstitutionPro</h1>
          <p className="text-blue-300/70 mt-1 text-sm">Enterprise Resource Planning Platform</p>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Schools", icon: "🏫" },
            { label: "Hospitals", icon: "🏥" },
            { label: "Organizations", icon: "🏢" },
          ].map(item => (
            <div key={item.label} className="bg-white/5 border border-white/10 rounded-lg p-3 text-center">
              <div className="text-xl mb-1">{item.icon}</div>
              <div className="text-xs text-blue-200/60">{item.label}</div>
            </div>
          ))}
        </div>

        <Card className="bg-white/95 shadow-2xl border-0">
          <CardHeader className="pb-4">
            <CardTitle className="text-xl text-slate-800">Sign in to your account</CardTitle>
            <CardDescription>Enter your credentials to access the platform</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="username" className="text-slate-700">Username</Label>
                <div className="relative">
                  <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="username"
                    data-testid="input-username"
                    type="text"
                    placeholder="Enter your username"
                    value={username}
                    onChange={e => setUsername(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-slate-700">Password</Label>
                <div className="relative">
                  <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    data-testid="input-password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="pl-9"
                    required
                  />
                </div>
              </div>
              <Button
                type="submit"
                data-testid="button-login"
                className="w-full bg-slate-800 hover:bg-slate-700 text-white"
                disabled={login.isPending}
              >
                {login.isPending ? "Signing in..." : (
                  <><span>Sign In</span><ArrowRight size={16} className="ml-2" /></>
                )}
              </Button>
            </form>
            <div className="mt-4 pt-4 border-t text-center">
              <a href={`${import.meta.env.BASE_URL}portal`} className="text-sm text-cyan-600 hover:text-cyan-700 flex items-center justify-center gap-1">
                <Globe size={14} />
                Student/Parent Portal
              </a>
            </div>
          </CardContent>
        </Card>

        <div className="mt-4 bg-white/5 border border-white/10 rounded-lg p-3 text-center">
          <p className="text-blue-200/60 text-xs">Default admin: <span className="text-blue-200 font-mono">admin</span> / <span className="text-blue-200 font-mono">admin123</span></p>
        </div>
      </div>
    </div>
  );
}
