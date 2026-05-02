import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, Users, Pencil, Trash2 } from "lucide-react";
import { useListClasses, useCreateClass, useDeleteClass, useListUsers } from "@workspace/api-client-react";
import { getListClassesQueryKey, getListUsersQueryKey } from "@workspace/api-client-react";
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
import type { SchoolClass, User } from "@workspace/api-client-react";

export default function Classes() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", stream: "", level: "", teacherId: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListClasses(institutionId, { query: { queryKey: getListClassesQueryKey(institutionId) } });
  const { data: teacherData } = useListUsers({ institutionId, role: "teacher" }, { query: { queryKey: getListUsersQueryKey({ institutionId, role: "teacher" }) } });
  const createClass = useCreateClass();
  const deleteClass = useDeleteClass();

  const classes = data as (SchoolClass & { studentCount: number; teacherName: string | null })[] | undefined;
  const teachers = teacherData as UserData[] | undefined;

  const handleCreate = () => {
    if (!form.name) { toast({ title: "Class name required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { name: form.name };
    if (form.stream) payload.stream = form.stream;
    if (form.level) payload.level = form.level;
    if (form.teacherId) payload.teacherId = parseInt(form.teacherId, 10);
    createClass.mutate({ institutionId, data: payload as Parameters<typeof createClass.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListClassesQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ name: "", stream: "", level: "", teacherId: "" });
        toast({ title: "Class created" });
      },
      onError: () => toast({ title: "Failed to create class", variant: "destructive" }),
    });
  };

  const handleDelete = (classId: number, name: string) => {
    if (!confirm(`Delete class "${name}"?`)) return;
    deleteClass.mutate({ institutionId, classId }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListClassesQueryKey(institutionId) }); toast({ title: "Class deleted" }); },
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Classes</span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Classes</h1>
            <p className="text-muted-foreground text-sm">{classes?.length ?? 0} classes registered</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Add Class</Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        ) : !classes?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <p>No classes yet.</p>
            <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Add first class</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map(cls => (
              <Card key={cls.id} className="border shadow-sm hover:shadow-md transition-shadow group">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold">{cls.name}</h3>
                      {cls.stream && <p className="text-sm text-muted-foreground">Stream: {cls.stream}</p>}
                      {cls.level && <p className="text-xs text-muted-foreground">Level: {cls.level}</p>}
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => handleDelete(cls.id, cls.name)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                  <div className="flex items-center gap-3 mt-3">
                    <Badge className="bg-blue-100 text-blue-700 flex items-center gap-1 text-xs">
                      <Users size={11} />{cls.studentCount} students
                    </Badge>
                  </div>
                  {cls.teacherName && <p className="text-xs text-muted-foreground mt-2">Teacher: {cls.teacherName}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Class</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Class Name *</Label>
              <Input placeholder="e.g. Form 1, Grade 6" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Stream</Label>
                <Input placeholder="e.g. East, West" value={form.stream} onChange={e => setForm(f => ({ ...f, stream: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Level</Label>
                <Input placeholder="e.g. Senior" value={form.level} onChange={e => setForm(f => ({ ...f, level: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Class Teacher</Label>
              <Select value={form.teacherId} onValueChange={v => setForm(f => ({ ...f, teacherId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select teacher" /></SelectTrigger>
                <SelectContent>
                  {teachers?.map(t => <SelectItem key={t.id} value={String(t.id)}>{t.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createClass.isPending}>{createClass.isPending ? "Saving..." : "Create Class"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
