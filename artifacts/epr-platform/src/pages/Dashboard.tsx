import { Link } from "wouter";
import { Building2, School, Hospital, Users, ArrowRight, Activity, Plus } from "lucide-react";
import { useGetDashboardOverview, useGetRecentActivity } from "@workspace/api-client-react";
import { getGetDashboardOverviewQueryKey, getGetRecentActivityQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Layout } from "@/components/Layout";
import type { DashboardOverview, ActivityItem } from "@workspace/api-client-react";

export default function Dashboard() {
  const { data: overview, isLoading: overviewLoading } = useGetDashboardOverview({
    query: { queryKey: getGetDashboardOverviewQueryKey() }
  });
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity(
    { limit: 15 },
    { query: { queryKey: getGetRecentActivityQueryKey({ limit: 15 }) } }
  );

  const ov = overview as DashboardOverview | undefined;
  const acts = activity as ActivityItem[] | undefined;

  const statCards = [
    { label: "Total Institutions", value: ov?.totalInstitutions ?? 0, icon: <Building2 size={20} />, color: "text-blue-600", bg: "bg-blue-50" },
    { label: "Schools", value: ov?.schoolCount ?? 0, icon: <School size={20} />, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Hospitals", value: ov?.hospitalCount ?? 0, icon: <Hospital size={20} />, color: "text-violet-600", bg: "bg-violet-50" },
    { label: "Total Users", value: ov?.totalUsers ?? 0, icon: <Users size={20} />, color: "text-amber-600", bg: "bg-amber-50" },
  ];

  const typeColor: Record<string, string> = {
    school: "bg-emerald-100 text-emerald-700",
    hospital: "bg-violet-100 text-violet-700",
    supermarket: "bg-orange-100 text-orange-700",
    other: "bg-slate-100 text-slate-700",
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Platform overview and recent activity</p>
          </div>
          <Link href="/institutions">
            <Button data-testid="button-add-institution" size="sm">
              <Plus size={16} className="mr-2" />Add Institution
            </Button>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statCards.map(card => (
            <Card key={card.label} className="border shadow-sm">
              <CardContent className="p-4">
                {overviewLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-7 w-12" />
                  </div>
                ) : (
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">{card.label}</p>
                      <p className="text-2xl font-bold mt-1">{card.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${card.bg}`}>
                      <span className={card.color}>{card.icon}</span>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Institutions */}
          <div className="lg:col-span-2">
            <Card className="border shadow-sm">
              <CardHeader className="pb-3 flex-row items-center justify-between">
                <CardTitle className="text-base font-semibold">Recent Institutions</CardTitle>
                <Link href="/institutions">
                  <Button variant="ghost" size="sm" className="text-xs h-7">
                    View all <ArrowRight size={12} className="ml-1" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                {overviewLoading ? (
                  <div className="p-4 space-y-3">
                    {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                  </div>
                ) : !ov?.recentInstitutions?.length ? (
                  <div className="p-8 text-center text-muted-foreground text-sm">
                    No institutions yet. <Link href="/institutions"><span className="text-primary cursor-pointer hover:underline">Add one</span></Link>
                  </div>
                ) : (
                  <div className="divide-y">
                    {ov.recentInstitutions.map(inst => (
                      <Link key={inst.id} href={`/institutions/${inst.id}`}>
                        <div data-testid={`row-institution-${inst.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/40 cursor-pointer transition-colors">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            {inst.type === "school" ? <School size={16} className="text-primary" /> : <Hospital size={16} className="text-primary" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">{inst.name}</p>
                            <p className="text-xs text-muted-foreground">{inst.code} · {inst.address ?? "No address"}</p>
                          </div>
                          <Badge className={`text-xs ${typeColor[inst.type] ?? typeColor.other}`}>{inst.type}</Badge>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <div>
            <Card className="border shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <Activity size={16} />Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {activityLoading ? (
                  <div className="p-4 space-y-3">
                    {[1,2,3,4].map(i => <Skeleton key={i} className="h-10 w-full" />)}
                  </div>
                ) : !acts?.length ? (
                  <p className="p-4 text-sm text-muted-foreground text-center">No recent activity</p>
                ) : (
                  <div className="divide-y max-h-80 overflow-y-auto">
                    {acts.map(act => (
                      <div key={act.id} data-testid={`activity-${act.id}`} className="px-4 py-3">
                        <p className="text-xs font-medium text-foreground leading-snug">{act.description}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {act.institutionName && <span className="font-medium">{act.institutionName} · </span>}
                          {new Date(act.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
