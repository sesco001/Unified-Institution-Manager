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

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/" />;
  }

  return <Component />;
}

function PublicRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
      </div>
    );
  }

  if (user) {
    return <Redirect to="/dashboard" />;
  }

  return <Component />;
}

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/" component={() => <PublicRoute component={Login} />} />
      <Route path="/portal" component={Portal} />

      {/* Protected routes */}
      <Route path="/dashboard" component={() => <ProtectedRoute component={Dashboard} />} />
      <Route path="/institutions" component={() => <ProtectedRoute component={Institutions} />} />
      <Route path="/institutions/:id" component={() => <ProtectedRoute component={InstitutionDetail} />} />
      <Route path="/users" component={() => <ProtectedRoute component={Users} />} />

      {/* School module */}
      <Route path="/institutions/:id/school/students" component={() => <ProtectedRoute component={Students} />} />
      <Route path="/institutions/:id/school/classes" component={() => <ProtectedRoute component={Classes} />} />
      <Route path="/institutions/:id/school/subjects" component={() => <ProtectedRoute component={Subjects} />} />
      <Route path="/institutions/:id/school/attendance" component={() => <ProtectedRoute component={Attendance} />} />
      <Route path="/institutions/:id/school/exams" component={() => <ProtectedRoute component={Exams} />} />
      <Route path="/institutions/:id/school/marks" component={() => <ProtectedRoute component={Marks} />} />
      <Route path="/institutions/:id/school/report-cards" component={() => <ProtectedRoute component={ReportCards} />} />
      <Route path="/institutions/:id/school/announcements" component={() => <ProtectedRoute component={Announcements} />} />

      {/* Hospital module */}
      <Route path="/institutions/:id/hospital/patients" component={() => <ProtectedRoute component={Patients} />} />
      <Route path="/institutions/:id/hospital/doctors" component={() => <ProtectedRoute component={Doctors} />} />
      <Route path="/institutions/:id/hospital/appointments" component={() => <ProtectedRoute component={Appointments} />} />
      <Route path="/institutions/:id/hospital/records" component={() => <ProtectedRoute component={MedicalRecords} />} />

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
