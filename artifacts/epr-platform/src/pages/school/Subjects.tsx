import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, BookOpen } from "lucide-react";
import { useListSubjects, useCreateSubject, useListClasses, useListUsers } from "@workspace/api-client-react";
import { getListSubjectsQueryKey, getListClassesQueryKey, getListUsersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import type { Subject, SchoolClass, User } from "@workspace/api-client-react";

type UserData = User;

export default function Subjects() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", code: "", classId: "", teacherId: "", maxMarks: "100", isCore: "true" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListSubjects(institutionId, {}, { query: { queryKey: getListSubjectsQueryKey(institutionId, {}) } });
  const { data: classData } = useListClasses(institutionId, { query: { queryKey: getListClassesQueryKey(institutionId) } });
  const { data: teacherData } = useListUsers({ institutionId, role: "teacher" }, { query: { queryKey: getListUsersQueryKey({ institutionId, role: "teacher" }) } });
  const createSubject = useCreateSubject();

  const { canManage } = useAuth();
  const subjects = data as (Subject & { teacherName: string | null })[] | undefined;
  const classes = classData as SchoolClass[] | undefined;
  const teachers = teacherData as UserData[] | undefined;

  const handleCreate = () => {
    if (!form.name) { toast({ title: "Subject name required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { name: form.name, isCore: form.isCore === "true", maxMarks: parseInt(form.maxMarks, 10) };
    if (form.code) payload.code = form.code;
    if (form.classId) payload.classId = parseInt(form.classId, 10);
    if (form.teacherId) payload.teacherId = parseInt(form.teacherId, 10);
    createSubject.mutate({ institutionId, data: payload as Parameters<typeof createSubject.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListSubjectsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ name: "", code: "", classId: "", teacherId: "", maxMarks: "100", isCore: "true" });
        toast({ title: "Subject created" });
      },
      onError: () => toast({ title: "Failed to create subject", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Subjects</span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Subjects</h1>
            <p className="text-muted-foreground text-sm">{subjects?.length ?? 0} subjects configured</p>
          </div>
          {canManage && <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Add Subject</Button>}
        </div>

        <Card className="border shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !subjects?.length ? (
            <div className="p-10 text-center text-muted-foreground">
              <BookOpen size={36} className="mx-auto opacity-30 mb-2" />
              <p>No subjects yet.</p>
              {canManage && <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Add first subject</Button>}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Teacher</TableHead>
                  <TableHead>Max Marks</TableHead>
                  <TableHead>Type</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subjects.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">{s.code ?? "-"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{(s as Record<string, unknown>).className as string ?? (s.classId ? `#${s.classId}` : "All classes")}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.teacherName ?? "-"}</TableCell>
                    <TableCell className="text-sm">{s.maxMarks ?? 100}</TableCell>
                    <TableCell><Badge className={`text-xs ${s.isCore ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-700"}`}>{s.isCore ? "Core" : "Elective"}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {canManage && <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Subject</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Subject Name *</Label>
                <Input placeholder="e.g. Mathematics" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Code</Label>
                <Input placeholder="e.g. MATH" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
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
                <Label>Teacher</Label>
                <Select value={form.teacherId} onValueChange={v => setForm(f => ({ ...f, teacherId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Unassigned" /></SelectTrigger>
                  <SelectContent>
                    {teachers?.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.fullName}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Max Marks</Label>
                <Input type="number" min="1" value={form.maxMarks} onChange={e => setForm(f => ({ ...f, maxMarks: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.isCore} onValueChange={v => setForm(f => ({ ...f, isCore: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="true">Core Subject</SelectItem>
                    <SelectItem value="false">Elective</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createSubject.isPending}>{createSubject.isPending ? "Saving..." : "Add Subject"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </Layout>
  );
}