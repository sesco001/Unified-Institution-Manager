import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import NotFound from "@/pages/not-found";

import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Institutions from "@/pages/Institutions";
import InstitutionDetail from "@/pages/InstitutionDetail";
import Users from "@/pages/Users";
import Portal from "@/pages/Portal";

import Students from "@/pages/school/Students";
import Classes from "@/pages/school/Classes";
import Subjects from "@/pages/school/Subjects";
import Attendance from "@/pages/school/Attendance";
import Exams from "@/pages/school/Exams";
import Marks from "@/pages/school/Marks";
import ReportCards from "@/pages/school/ReportCards";
import Announcements from "@/pages/school/Announcements";

import Patients from "@/pages/hospital/Patients";
import Doctors from "@/pages/hospital/Doctors";
import Appointments from "@/pages/hospital/Appointments";
import MedicalRecords from "@/pages/hospital/MedicalRecords";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30000,
    },
  },
});

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center space-y-3">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
      <p className="text-sm text-muted-foreground">Loading...</p>
    </div>
  </div>
);

function ProtectedRoute({ component: Component, roles }: { component: React.ComponentType; roles?: string[] }) {
  const { user, isLoading, homeRoute } = useAuth();

  if (isLoading) return <LoadingSpinner />;
  if (!user) return <Redirect to="/" />;

  if (roles && !roles.includes(user.role ?? "")) {
    return <Redirect to={homeRoute} />;
  }

  return <Component />;
}

function InstitutionRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading, homeRoute } = useAuth();

  if (isLoading) return <LoadingSpinner />;
  if (!user) return <Redirect to="/" />;

  const restrictedRoles = ["student", "parent"];
  if (restrictedRoles.includes(user.role ?? "")) {
    return <Redirect to={homeRoute} />;
  }

  return <Component />;
}

function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading, homeRoute } = useAuth();

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
    </div>
  );

  if (user) return <Redirect to={homeRoute} />;

  return <Component />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => <PublicRoute component={Login} />} />
      <Route path="/portal" component={Portal} />

      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} roles={["super_admin"]} />} />
      <Route path="/institutions" component={() => <ProtectedRoute component={Institutions} roles={["super_admin", "admin"]} />} />
      <Route path="/institutions/:id" component={() => <InstitutionRoute component={InstitutionDetail} />} />
      <Route path="/users" component={() => <ProtectedRoute component={Users} roles={["super_admin", "admin"]} />} />

      <Route path="/institutions/:id/school/students" component={() => <InstitutionRoute component={Students} />} />
      <Route path="/institutions/:id/school/classes" component={() => <InstitutionRoute component={Classes} />} />
      <Route path="/institutions/:id/school/subjects" component={() => <InstitutionRoute component={Subjects} />} />
      <Route path="/institutions/:id/school/attendance" component={() => <InstitutionRoute component={Attendance} />} />
      <Route path="/institutions/:id/school/exams" component={() => <InstitutionRoute component={Exams} />} />
      <Route path="/institutions/:id/school/marks" component={() => <InstitutionRoute component={Marks} />} />
      <Route path="/institutions/:id/school/report-cards" component={() => <InstitutionRoute component={ReportCards} />} />
      <Route path="/institutions/:id/school/announcements" component={() => <InstitutionRoute component={Announcements} />} />

      <Route path="/institutions/:id/hospital/patients" component={() => <InstitutionRoute component={Patients} />} />
      <Route path="/institutions/:id/hospital/doctors" component={() => <InstitutionRoute component={Doctors} />} />
      <Route path="/institutions/:id/hospital/appointments" component={() => <InstitutionRoute component={Appointments} />} />
      <Route path="/institutions/:id/hospital/records" component={() => <InstitutionRoute component={MedicalRecords} />} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
