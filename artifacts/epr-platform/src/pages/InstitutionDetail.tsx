import { useParams, Link } from "wouter";
import { School, Hospital, Building2, Users, ArrowLeft, ShoppingCart } from "lucide-react";
import { useGetInstitution, useGetInstitutionStats } from "@workspace/api-client-react";
import { getGetInstitutionQueryKey, getGetInstitutionStatsQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/contexts/AuthContext";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Institution, InstitutionStats } from "@workspace/api-client-react";

const allSchoolModules = [
  { label: "Students", href: "school/students", icon: "👩‍🎓", desc: "Student registry & enrollment", adminOnly: false },
  { label: "Classes", href: "school/classes", icon: "🏫", desc: "CBC / 8-4-4 class management", adminOnly: true },
  { label: "Subjects", href: "school/subjects", icon: "📚", desc: "Curriculum & subject allocation", adminOnly: false },
  { label: "Attendance", href: "school/attendance", icon: "✅", desc: "Daily attendance register", adminOnly: false },
  { label: "Exams", href: "school/exams", icon: "📝", desc: "Exam management & cards", adminOnly: false },
  { label: "Marks", href: "school/marks", icon: "📊", desc: "Mark entry & upload", adminOnly: false },
  { label: "Report Cards", href: "school/report-cards", icon: "📋", desc: "Auto-generated report cards", adminOnly: false },
  { label: "Announcements", href: "school/announcements", icon: "📢", desc: "School-wide announcements", adminOnly: false },
];

const hospitalModules = [
  { label: "Patients", href: "hospital/patients", icon: "🏥", desc: "Patient registry", adminOnly: false },
  { label: "Doctors", href: "hospital/doctors", icon: "👨‍⚕️", desc: "Doctor roster & specializations", adminOnly: false },
  { label: "Appointments", href: "hospital/appointments", icon: "📅", desc: "Appointment scheduling", adminOnly: false },
  { label: "Medical Records", href: "hospital/records", icon: "📄", desc: "Patient medical records", adminOnly: false },
];

export default function InstitutionDetail() {
  const { id } = useParams<{ id: string }>();
  const instId = parseInt(id, 10);
  const { canManage, isTeacher, isSuperAdmin, homeRoute } = useAuth();

  const { data, isLoading } = useGetInstitution(instId, {
    query: { enabled: !!instId, queryKey: getGetInstitutionQueryKey(instId) }
  });
  const { data: stats, isLoading: statsLoading } = useGetInstitutionStats(instId, {
    query: { enabled: !!instId, queryKey: getGetInstitutionStatsQueryKey(instId) }
  });

  const inst = data as Institution | undefined;
  const s = stats as InstitutionStats | undefined;

  const typeIconMap: Record<string, React.ReactNode> = {
    school: <School size={20} className="text-emerald-600" />,
    hospital: <Hospital size={20} className="text-violet-600" />,
    supermarket: <ShoppingCart size={20} className="text-orange-600" />,
    other: <Building2 size={20} className="text-slate-600" />,
  };

  const schoolModules = canManage
    ? allSchoolModules
    : allSchoolModules.filter(m => !m.adminOnly);

  const modules = inst?.type === "school" ? schoolModules : inst?.type === "hospital" ? hospitalModules : [];

  const backHref = isSuperAdmin ? "/institutions" : homeRoute;
  const backLabel = isSuperAdmin ? "Institutions" : "Home";

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Link href={backHref}>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <ArrowLeft size={14} />{backLabel}
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <Skeleton className="h-28 w-full rounded-xl" />
        ) : !inst ? (
          <p className="text-muted-foreground">Institution not found</p>
        ) : (
          <>
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                {typeIconMap[inst.type] ?? typeIconMap.other}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-2xl font-bold">{inst.name}</h1>
                  <Badge className="text-xs">{inst.type}</Badge>
                  {!inst.isActive && <Badge variant="destructive" className="text-xs">Inactive</Badge>}
                  {isTeacher && <Badge variant="secondary" className="text-xs bg-amber-100 text-amber-700 border-amber-200">Teacher View</Badge>}
                </div>
                <p className="text-muted-foreground text-sm mt-0.5">
                  Code: <span className="font-mono font-medium">{inst.code}</span>
                  {inst.address && ` · ${inst.address}`}
                  {inst.phone && ` · ${inst.phone}`}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                ...(canManage ? [
                  { label: "Total Users", value: s?.totalUsers ?? "-", icon: <Users size={16} /> },
                  { label: "Active Users", value: s?.activeUsers ?? "-", icon: <Users size={16} /> },
                ] : []),
                ...(inst.type === "school" ? [
                  { label: "Students", value: s?.moduleStats?.students ?? "-", icon: "👩‍🎓" },
                ] : []),
                ...(inst.type === "hospital" ? [
                  { label: "Patients", value: s?.moduleStats?.patients ?? "-", icon: "🏥" },
                  { label: "Doctors", value: s?.moduleStats?.doctors ?? "-", icon: "👨‍⚕️" },
                ] : []),
              ].map(stat => (
                <Card key={stat.label} className="border shadow-sm">
                  <CardContent className="p-4">
                    {statsLoading ? <Skeleton className="h-10 w-full" /> : (
                      <div>
                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                        <p className="text-2xl font-bold mt-0.5">{String(stat.value)}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {modules.length > 0 && (
              <div>
                <h2 className="text-base font-semibold mb-3">
                  {inst.type === "school" ? "School Modules" : "Hospital Modules"}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {modules.map(mod => (
                    <Link key={mod.label} href={`/institutions/${id}/${mod.href}`}>
                      <Card className="border shadow-sm hover:shadow-md hover:border-primary/40 transition-all cursor-pointer group">
                        <CardContent className="p-4">
                          <div className="text-2xl mb-2">{mod.icon}</div>
                          <h3 className="font-semibold text-sm group-hover:text-primary transition-colors">{mod.label}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">{mod.desc}</p>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}
