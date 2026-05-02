import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, FileText, Calendar, BookOpen } from "lucide-react";
import { useListExams, useCreateExam, useListClasses } from "@workspace/api-client-react";
import { getListExamsQueryKey, getListClassesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import type { Exam, SchoolClass } from "@workspace/api-client-react";

const statusColors: Record<string, string> = {
  upcoming: "bg-blue-100 text-blue-700",
  ongoing: "bg-amber-100 text-amber-700",
  completed: "bg-green-100 text-green-700",
};

const terms = ["Term 1", "Term 2", "Term 3", "Semester 1", "Semester 2"];
const currentYear = new Date().getFullYear();
const years = [String(currentYear - 1), String(currentYear), String(currentYear + 1)];

export default function Exams() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", term: "Term 1", year: String(currentYear), classId: "", startDate: "", endDate: "", status: "upcoming" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListExams(institutionId, {}, { query: { queryKey: getListExamsQueryKey(institutionId, {}) } });
  const { data: classData } = useListClasses(institutionId, { query: { queryKey: getListClassesQueryKey(institutionId) } });
  const createExam = useCreateExam();

  const { canManage } = useAuth();
  const exams = data as Exam[] | undefined;
  const classes = classData as SchoolClass[] | undefined;

  const handleCreate = () => {
    if (!form.name || !form.term || !form.year) { toast({ title: "Name, term, and year required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { name: form.name, term: form.term, year: form.year, status: form.status };
    if (form.classId) payload.classId = parseInt(form.classId, 10);
    if (form.startDate) payload.startDate = form.startDate;
    if (form.endDate) payload.endDate = form.endDate;

    createExam.mutate({ institutionId, data: payload as Parameters<typeof createExam.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListExamsQueryKey(institutionId, {}) });
        setShowCreate(false);
        setForm({ name: "", term: "Term 1", year: String(currentYear), classId: "", startDate: "", endDate: "", status: "upcoming" });
        toast({ title: "Exam created" });
      },
      onError: () => toast({ title: "Failed to create exam", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Exams</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Exams</h1>
            <p className="text-muted-foreground text-sm">{exams?.length ?? 0} exams configured</p>
          </div>
          {canManage && <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Create Exam</Button>}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        ) : !exams?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <FileText size={36} className="mx-auto opacity-30 mb-2" />
            <p>No exams yet.</p>
            {canManage && <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Create first exam</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {exams.map(exam => (
              <Card key={exam.id} className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                      <BookOpen size={16} className="text-primary" />
                    </div>
                    <Badge className={`text-xs ${statusColors[exam.status ?? "upcoming"]}`}>{exam.status}</Badge>
                  </div>
                  <h3 className="font-semibold">{exam.name}</h3>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{exam.term}</span>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{exam.year}</span>
                  </div>
                  {(exam as Record<string, unknown>).className && (
                    <p className="text-xs text-muted-foreground mt-2">Class: {(exam as Record<string, unknown>).className as string}</p>
                  )}
                  {exam.startDate && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Calendar size={11} />{exam.startDate}{exam.endDate ? ` – ${exam.endDate}` : ""}
                    </p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {canManage && <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Create Exam</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Exam Name *</Label>
              <Input placeholder="e.g. End of Term 1 Exams" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Term *</Label>
                <Select value={form.term} onValueChange={v => setForm(f => ({ ...f, term: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{terms.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Year *</Label>
                <Select value={form.year} onValueChange={v => setForm(f => ({ ...f, year: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select value={form.classId} onValueChange={v => setForm(f => ({ ...f, classId: v }))}>
                  <SelectTrigger><SelectValue placeholder="All classes" /></SelectTrigger>
                  <SelectContent>
                    {classes?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.stream ? ` - ${c.stream}` : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upcoming">Upcoming</SelectItem>
                    <SelectItem value="ongoing">Ongoing</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Start Date</Label>
                <Input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>End Date</Label>
                <Input type="date" value={form.endDate} onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createExam.isPending}>{createExam.isPending ? "Saving..." : "Create Exam"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </Layout>
  );
}
