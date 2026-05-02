import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Building2, LayoutDashboard, Users,
  ChevronRight, ChevronLeft, LogOut, Menu, X,
  School, BookOpen, ClipboardList, CalendarCheck,
  FileText, BarChart2, Megaphone, Heart, Stethoscope,
  Calendar, Activity
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

function buildNav(user: { role?: string | null; institutionId?: number | null } | null): NavItem[] {
  if (!user) return [];
  const role = user.role ?? "";
  const instId = user.institutionId;

  if (role === "super_admin") {
    return [
      { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard size={18} /> },
      { label: "Institutions", href: "/institutions", icon: <Building2 size={18} /> },
      { label: "Users", href: "/users", icon: <Users size={18} /> },
    ];
  }

  if (role === "admin") {
    const base: NavItem[] = [
      { label: "My Institution", href: `/institutions/${instId}`, icon: <Building2 size={18} /> },
      { label: "Users", href: "/users", icon: <Users size={18} /> },
    ];
    return base;
  }

  if (role === "teacher" && instId) {
    return [
      { label: "My School", href: `/institutions/${instId}`, icon: <School size={18} /> },
      { label: "Subjects", href: `/institutions/${instId}/school/subjects`, icon: <BookOpen size={18} /> },
      { label: "Students", href: `/institutions/${instId}/school/students`, icon: <Users size={18} /> },
      { label: "Attendance", href: `/institutions/${instId}/school/attendance`, icon: <CalendarCheck size={18} /> },
      { label: "Exams", href: `/institutions/${instId}/school/exams`, icon: <FileText size={18} /> },
      { label: "Marks", href: `/institutions/${instId}/school/marks`, icon: <BarChart2 size={18} /> },
      { label: "Announcements", href: `/institutions/${instId}/school/announcements`, icon: <Megaphone size={18} /> },
    ];
  }

  if ((role === "doctor" || role === "nurse" || role === "receptionist") && instId) {
    return [
      { label: "My Hospital", href: `/institutions/${instId}`, icon: <Heart size={18} /> },
      { label: "Patients", href: `/institutions/${instId}/hospital/patients`, icon: <Users size={18} /> },
      { label: "Doctors", href: `/institutions/${instId}/hospital/doctors`, icon: <Stethoscope size={18} /> },
      { label: "Appointments", href: `/institutions/${instId}/hospital/appointments`, icon: <Calendar size={18} /> },
      { label: "Records", href: `/institutions/${instId}/hospital/records`, icon: <Activity size={18} /> },
    ];
  }

  return [];
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [location] = useLocation();
  const { user } = useAuth();
  const logout = useLogout();
  const qc = useQueryClient();

  const navItems = buildNav(user);

  const handleLogout = () => {
    logout.mutate({}, {
      onSuccess: () => {
        qc.clear();
        window.location.href = import.meta.env.BASE_URL;
      }
    });
  };

  const NavLink = ({ item }: { item: NavItem }) => {
    const active = location === item.href || (item.href !== `/institutions/${user?.institutionId}` && location.startsWith(item.href));
    return (
      <Link href={item.href}>
        <div
          data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
          className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-md cursor-pointer transition-all duration-150",
            active
              ? "bg-sidebar-primary/20 text-sidebar-primary font-semibold"
              : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          )}
        >
          <span className={cn("flex-shrink-0", active ? "text-sidebar-primary" : "")}>{item.icon}</span>
          {!collapsed && <span className="text-sm truncate">{item.label}</span>}
          {active && !collapsed && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary flex-shrink-0" />}
        </div>
      </Link>
    );
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setMobileOpen(false)} />
      )}

      <aside
        className={cn(
          "fixed lg:relative inset-y-0 left-0 z-50 flex flex-col bg-sidebar border-r border-sidebar-border transition-all duration-200",
          collapsed ? "w-16" : "w-60",
          mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className={cn("flex items-center gap-3 px-4 py-4 border-b border-sidebar-border", collapsed && "justify-center px-2")}>
          <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <Building2 size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-white font-bold text-sm leading-tight">InstitutionPro</div>
              <div className="text-sidebar-foreground/50 text-xs">ERP Platform</div>
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-2 space-y-1">
          {!collapsed && navItems.length > 0 && (
            <div className="text-xs text-sidebar-foreground/40 uppercase tracking-wider px-3 pb-1 pt-2">Menu</div>
          )}
          {navItems.map(item => <NavLink key={item.href} item={item} />)}
        </nav>

        <div className="border-t border-sidebar-border p-2 space-y-1">
          {user && !collapsed && (
            <div className="px-3 py-2">
              <div className="text-white text-sm font-medium truncate">{user.fullName}</div>
              <Badge variant="secondary" className="text-xs mt-0.5 bg-sidebar-primary/20 text-sidebar-primary border-0">
                {user.role?.replace(/_/g, " ")}
              </Badge>
            </div>
          )}
          <button
            onClick={handleLogout}
            data-testid="button-logout"
            className="flex items-center gap-3 px-3 py-2.5 rounded-md w-full text-sidebar-foreground/70 hover:bg-destructive/20 hover:text-red-400 transition-all text-sm"
          >
            <LogOut size={16} />
            {!collapsed && "Logout"}
          </button>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center gap-3 px-3 py-2 rounded-md w-full text-sidebar-foreground/50 hover:text-sidebar-foreground transition-all text-sm"
          >
            {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span className="text-xs">Collapse</span></>}
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="h-14 border-b border-border bg-white flex items-center gap-3 px-4 flex-shrink-0">
          <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden p-1.5 rounded hover:bg-muted">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex-1" />
          {user && (
            <div className="text-sm text-muted-foreground hidden sm:block">
              Welcome, <span className="font-medium text-foreground">{user.fullName}</span>
            </div>
          )}
        </header>

        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
