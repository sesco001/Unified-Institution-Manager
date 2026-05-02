import { useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Zap, FileText, TrendingUp, Award } from "lucide-react";
import { useListExams, useListReportCards, useGenerateReportCards } from "@workspace/api-client-react";
import { getListExamsQueryKey, getListReportCardsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Exam, ReportCard } from "@workspace/api-client-react";

const gradeColor: Record<string, string> = {
  A: "bg-green-100 text-green-700",
  B: "bg-blue-100 text-blue-700",
  C: "bg-amber-100 text-amber-700",
  D: "bg-orange-100 text-orange-700",
  E: "bg-red-100 text-red-700",
};

export default function ReportCards() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [selectedExam, setSelectedExam] = useState("");
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: examData } = useListExams(institutionId, {}, { query: { queryKey: getListExamsQueryKey(institutionId, {}) } });
  const { data, isLoading } = useListReportCards(
    institutionId,
    { examId: selectedExam ? parseInt(selectedExam, 10) : undefined },
    { query: { enabled: !!selectedExam, queryKey: getListReportCardsQueryKey(institutionId, { examId: selectedExam ? parseInt(selectedExam, 10) : undefined }) } }
  );
  const generateCards = useGenerateReportCards();

  const exams = examData as Exam[] | undefined;
  const cards = data as ReportCard[] | undefined;

  const handleGenerate = () => {
    if (!selectedExam) { toast({ title: "Select an exam first", variant: "destructive" }); return; }
    generateCards.mutate({ institutionId, data: { examId: parseInt(selectedExam, 10) } }, {
      onSuccess: (res: unknown) => {
        const r = res as { message?: string };
        qc.invalidateQueries({ queryKey: getListReportCardsQueryKey(institutionId) });
        toast({ title: "Report cards generated", description: r.message });
      },
      onError: () => toast({ title: "Generation failed", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Report Cards</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Report Cards</h1>
            <p className="text-muted-foreground text-sm">Auto-calculated academic performance reports</p>
          </div>
          <Button onClick={handleGenerate} disabled={generateCards.isPending || !selectedExam} className="gap-2">
            <Zap size={16} />{generateCards.isPending ? "Generating..." : "Generate Report Cards"}
          </Button>
        </div>

        <Card className="border shadow-sm">
          <CardContent className="p-4 flex gap-4 items-end">
            <div className="flex-1 max-w-sm">
              <label className="text-xs text-muted-foreground mb-1 block">Select Exam</label>
              <Select value={selectedExam} onValueChange={setSelectedExam}>
                <SelectTrigger><SelectValue placeholder="Choose an exam..." /></SelectTrigger>
                <SelectContent>
                  {exams?.map(e => <SelectItem key={e.id} value={String(e.id)}>{e.name} ({e.term} {e.year})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {!selectedExam ? (
          <div className="text-center py-14 text-muted-foreground">
            <FileText size={40} className="mx-auto opacity-30 mb-3" />
            <p>Select an exam to view or generate report cards</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-14" />)}</div>
        ) : !cards?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <FileText size={40} className="mx-auto opacity-30 mb-3" />
            <p>No report cards generated yet for this exam.</p>
            <p className="text-sm mt-1">Make sure marks have been uploaded first, then click "Generate Report Cards".</p>
          </div>
        ) : (
          <>
            {/* Stats summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Students</p>
                  <p className="text-xl font-bold">{cards.length}</p>
                </CardContent>
              </Card>
              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Avg. Mean</p>
                  <p className="text-xl font-bold">{(cards.reduce((a, c) => a + (c.mean ?? 0), 0) / cards.length).toFixed(1)}%</p>
                </CardContent>
              </Card>
              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Highest Score</p>
                  <p className="text-xl font-bold">{Math.max(...cards.map(c => c.mean ?? 0)).toFixed(1)}%</p>
                </CardContent>
              </Card>
              <Card className="border shadow-sm">
                <CardContent className="p-3">
                  <p className="text-xs text-muted-foreground">Pass Rate (&gt;50%)</p>
                  <p className="text-xl font-bold">{Math.round((cards.filter(c => (c.mean ?? 0) >= 50).length / cards.length) * 100)}%</p>
                </CardContent>
              </Card>
            </div>

            <Card className="border shadow-sm overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Position</TableHead>
                    <TableHead>Admission No.</TableHead>
                    <TableHead>Student Name</TableHead>
                    <TableHead>Total Marks</TableHead>
                    <TableHead>Mean %</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Class Size</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...cards].sort((a, b) => (a.position ?? 999) - (b.position ?? 999)).map(card => (
                    <TableRow key={card.id}>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {(card.position ?? 0) <= 3 && <Award size={13} className={card.position === 1 ? "text-amber-500" : card.position === 2 ? "text-slate-400" : "text-amber-700"} />}
                          <span className="font-semibold">{card.position ?? "-"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-sm">{(card as Record<string, unknown>).admissionNumber as string ?? "-"}</TableCell>
                      <TableCell className="font-medium">{(card as Record<string, unknown>).studentName as string ?? "-"}</TableCell>
                      <TableCell>{card.totalMarks?.toFixed(1)} / {card.maxTotalMarks?.toFixed(0)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <TrendingUp size={13} className="text-muted-foreground" />
                          {card.mean?.toFixed(1)}%
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={`text-xs ${gradeColor[card.grade ?? ""] ?? "bg-slate-100 text-slate-700"}`}>{card.grade ?? "-"}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">{card.classSize ?? "-"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </>
        )}
      </div>
    </Layout>
  );
}
