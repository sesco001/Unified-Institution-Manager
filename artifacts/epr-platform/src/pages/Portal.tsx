import { useState } from "react";
import { Link } from "wouter";
import { GraduationCap, Search, ArrowLeft, Megaphone, Award } from "lucide-react";
import { useListInstitutions, useListAnnouncements, useListReportCards } from "@workspace/api-client-react";
import { getListInstitutionsQueryKey, getListAnnouncementsQueryKey, getListReportCardsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import type { Institution, Announcement, ReportCard } from "@workspace/api-client-react";

export default function Portal() {
  const [institutionId, setInstitutionId] = useState("");
  const [admissionNumber, setAdmissionNumber] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const { data: instData } = useListInstitutions({ type: "school" }, { query: { queryKey: getListInstitutionsQueryKey({ type: "school" }) } });
  const institutions = instData as Institution[] | undefined;

  const { data: annData } = useListAnnouncements(
    parseInt(institutionId, 10),
    {},
    { query: { enabled: submitted && !!institutionId, queryKey: getListAnnouncementsQueryKey(parseInt(institutionId, 10), {}) } }
  );
  const { data: reportData } = useListReportCards(
    parseInt(institutionId, 10),
    {},
    { query: { enabled: submitted && !!institutionId, queryKey: getListReportCardsQueryKey(parseInt(institutionId, 10), {}) } }
  );

  const announcements = annData as Announcement[] | undefined;
  const allReports = reportData as ReportCard[] | undefined;

  const studentReports = submitted && admissionNumber && allReports
    ? allReports.filter(r => ((r as Record<string, unknown>).admissionNumber as string)?.toLowerCase() === admissionNumber.toLowerCase())
    : [];

  const handleSubmit = () => {
    if (!institutionId || !admissionNumber) {
      toast({ title: "Please select a school and enter admission number", variant: "destructive" }); return;
    }
    setSubmitted(true);
  };

  const gradeColor: Record<string, string> = { A: "bg-green-100 text-green-700", B: "bg-blue-100 text-blue-700", C: "bg-amber-100 text-amber-700", D: "bg-orange-100 text-orange-700", E: "bg-red-100 text-red-700" };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50/50">
      <div className="max-w-2xl mx-auto p-4 py-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 border border-primary/20 mb-3">
            <GraduationCap size={24} className="text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">Student & Parent Portal</h1>
          <p className="text-muted-foreground text-sm mt-1">View results, report cards, and school announcements</p>
          <Link href="/" className="inline-flex items-center gap-1 text-sm text-primary hover:underline mt-2">
            <ArrowLeft size={13} />Back to Staff Login
          </Link>
        </div>

        {!submitted ? (
          <Card className="border shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Access Your Results</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label>School</Label>
                <Select value={institutionId} onValueChange={setInstitutionId}>
                  <SelectTrigger><SelectValue placeholder="Select your school" /></SelectTrigger>
                  <SelectContent>
                    {institutions?.map(i => <SelectItem key={i.id} value={String(i.id)}>{i.name} ({i.code})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Admission Number</Label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="e.g. ADM001" value={admissionNumber} onChange={e => setAdmissionNumber(e.target.value)} className="pl-9" onKeyDown={e => e.key === "Enter" && handleSubmit()} />
                </div>
              </div>
              <Button className="w-full" onClick={handleSubmit}>Access Portal</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-lg">Results for <span className="text-primary font-mono">{admissionNumber}</span></h2>
              <Button variant="outline" size="sm" onClick={() => { setSubmitted(false); setAdmissionNumber(""); }}>Change</Button>
            </div>

            {/* Report Cards */}
            {studentReports.length > 0 ? (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Award size={14} />Report Cards
                </h3>
                {studentReports.map(card => (
                  <Card key={card.id} className="border shadow-sm">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <p className="font-semibold">{(card as Record<string, unknown>).examName as string}</p>
                          <p className="text-sm text-muted-foreground">{(card as Record<string, unknown>).term as string} · {(card as Record<string, unknown>).year as string}</p>
                        </div>
                        <Badge className={`${gradeColor[card.grade ?? ""] ?? "bg-slate-100 text-slate-700"} text-lg px-3 py-1`}>{card.grade ?? "-"}</Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3 text-center">
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">Total</p>
                          <p className="font-bold">{card.totalMarks?.toFixed(0)}/{card.maxTotalMarks?.toFixed(0)}</p>
                        </div>
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">Mean</p>
                          <p className="font-bold">{card.mean?.toFixed(1)}%</p>
                        </div>
                        <div className="bg-muted rounded-lg p-2">
                          <p className="text-xs text-muted-foreground">Position</p>
                          <p className="font-bold">{card.position ?? "-"} / {card.classSize ?? "-"}</p>
                        </div>
                      </div>
                      {card.teacherComment && (
                        <p className="text-xs text-muted-foreground mt-3 italic">"{card.teacherComment}"</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border">
                <CardContent className="p-6 text-center text-muted-foreground text-sm">
                  No report cards found for admission number <strong>{admissionNumber}</strong>.<br />Check the admission number or contact the school office.
                </CardContent>
              </Card>
            )}

            {/* Announcements */}
            {announcements && announcements.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-2">
                  <Megaphone size={14} />School Announcements
                </h3>
                {announcements.filter(a => a.audience === "all" || a.audience === "students" || a.audience === "parents").map(ann => (
                  <Card key={ann.id} className="border">
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2 mb-1">
                        <h4 className="font-medium text-sm">{ann.title}</h4>
                        <Badge className="text-xs bg-blue-100 text-blue-700 flex-shrink-0">{ann.audience}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{ann.content}</p>
                      <p className="text-xs text-muted-foreground mt-2">{new Date(ann.createdAt).toLocaleDateString()}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
