import { useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, Upload, Save } from "lucide-react";
import { useListExams, useListSubjects, useListStudents, useListMarks, useUploadMarks } from "@workspace/api-client-react";
import { getListExamsQueryKey, getListSubjectsQueryKey, getListStudentsQueryKey, getListMarksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Exam, Subject, Student, Mark } from "@workspace/api-client-react";

export default function Marks() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [selectedExam, setSelectedExam] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [marksMap, setMarksMap] = useState<Record<number, string>>({});
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: examData } = useListExams(institutionId, {}, { query: { queryKey: getListExamsQueryKey(institutionId, {}) } });
  const { data: subjectData } = useListSubjects(institutionId, {}, { query: { queryKey: getListSubjectsQueryKey(institutionId, {}) } });
  const exams = examData as Exam[] | undefined;
  const subjects = subjectData as Subject[] | undefined;

  const selectedExamObj = exams?.find(e => String(e.id) === selectedExam);
  const classId = selectedExamObj?.classId ?? undefined;

  const { data: studentData, isLoading: studentsLoading } = useListStudents(
    institutionId,
    { classId },
    { query: { enabled: !!selectedExam, queryKey: getListStudentsQueryKey(institutionId, { classId }) } }
  );
  const { data: existingMarks } = useListMarks(
    institutionId,
    { examId: selectedExam ? parseInt(selectedExam, 10) : undefined, subjectId: selectedSubject ? parseInt(selectedSubject, 10) : undefined },
    {
      query: {
        enabled: !!selectedExam && !!selectedSubject,
        queryKey: getListMarksQueryKey(institutionId, { examId: selectedExam ? parseInt(selectedExam, 10) : undefined, subjectId: selectedSubject ? parseInt(selectedSubject, 10) : undefined }),
        onSuccess: (data: unknown) => {
          const marks = data as Mark[];
          const map: Record<number, string> = {};
          marks.forEach(m => { map[m.studentId] = String(m.marksObtained); });
          setMarksMap(map);
        }
      }
    }
  );
  const uploadMarks = useUploadMarks();

  const students = studentData as Student[] | undefined;

  const handleSave = () => {
    if (!selectedExam || !selectedSubject) { toast({ title: "Select exam and subject", variant: "destructive" }); return; }
    const marks = students?.filter(s => marksMap[s.id] !== undefined && marksMap[s.id] !== "").map(s => ({
      studentId: s.id,
      marksObtained: parseFloat(marksMap[s.id]),
    })) ?? [];

    if (!marks.length) { toast({ title: "Enter at least one mark", variant: "destructive" }); return; }

    uploadMarks.mutate({
      institutionId,
      data: { examId: parseInt(selectedExam, 10), subjectId: parseInt(selectedSubject, 10), marks }
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMarksQueryKey(institutionId) });
        toast({ title: "Marks saved" });
      },
      onError: () => toast({ title: "Failed to save marks", variant: "destructive" }),
    });
  };

  function gradeFromPct(pct: number) {
    if (pct >= 80) return "A";
    if (pct >= 70) return "B";
    if (pct >= 60) return "C";
    if (pct >= 50) return "D";
    return "E";
  }

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Marks</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Mark Entry</h1>
            <p className="text-muted-foreground text-sm">Enter student marks per subject and exam</p>
          </div>
          <Button onClick={handleSave} disabled={uploadMarks.isPending || !selectedExam || !selectedSubject}>
            <Save size={16} className="mr-2" />{uploadMarks.isPending ? "Saving..." : "Save Marks"}
          </Button>
        </div>

        <Card className="border shadow-sm">
          <CardContent className="p-4 flex gap-4 flex-wrap">
            <div className="flex-1 min-w-44">
              <label className="text-xs text-muted-foreground mb-1 block">Exam</label>
              <Select value={selectedExam} onValueChange={v => { setSelectedExam(v); setMarksMap({}); }}>
                <SelectTrigger><SelectValue placeholder="Select exam" /></SelectTrigger>
                <SelectContent>
                  {exams?.map(e => <SelectItem key={e.id} value={String(e.id)}>{e.name} ({e.term} {e.year})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 min-w-44">
              <label className="text-xs text-muted-foreground mb-1 block">Subject</label>
              <Select value={selectedSubject} onValueChange={v => { setSelectedSubject(v); setMarksMap({}); }}>
                <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                <SelectContent>
                  {subjects?.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {!selectedExam || !selectedSubject ? (
          <p className="text-center text-muted-foreground py-10">Select an exam and subject to enter marks</p>
        ) : studentsLoading ? (
          <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-12" />)}</div>
        ) : !students?.length ? (
          <p className="text-center text-muted-foreground py-10">No students found for this exam's class</p>
        ) : (
          <Card className="border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Admission No.</TableHead>
                  <TableHead>Student Name</TableHead>
                  <TableHead>Marks (out of 100)</TableHead>
                  <TableHead>Grade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s, idx) => {
                  const val = marksMap[s.id] ?? "";
                  const pct = val ? parseFloat(val) : null;
                  const grade = pct !== null && !isNaN(pct) ? gradeFromPct(pct) : "-";
                  const gradeColor = grade === "A" ? "bg-green-100 text-green-700" : grade === "B" ? "bg-blue-100 text-blue-700" : grade === "C" ? "bg-amber-100 text-amber-700" : grade === "D" ? "bg-orange-100 text-orange-700" : grade === "E" ? "bg-red-100 text-red-700" : "";
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="text-muted-foreground text-sm">{idx + 1}</TableCell>
                      <TableCell className="font-mono text-sm">{s.admissionNumber}</TableCell>
                      <TableCell className="font-medium">{s.fullName}</TableCell>
                      <TableCell>
                        <Input
                          type="number" min="0" max="100" step="0.5" placeholder="0-100"
                          value={val}
                          onChange={e => setMarksMap(prev => ({ ...prev, [s.id]: e.target.value }))}
                          className="w-28 h-8 text-sm"
                        />
                      </TableCell>
                      <TableCell>
                        {grade !== "-" ? <Badge className={`text-xs ${gradeColor}`}>{grade}</Badge> : <span className="text-muted-foreground">-</span>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </Layout>
  );
}
