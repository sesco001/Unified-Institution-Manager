import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, Search, ArrowLeft, User, ChevronRight } from "lucide-react";
import { useListStudents, useCreateStudent, useListClasses } from "@workspace/api-client-react";
import { getListStudentsQueryKey, getListClassesQueryKey } from "@workspace/api-client-react";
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
import type { Student, SchoolClass } from "@workspace/api-client-react";

export default function Students() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ admissionNumber: "", fullName: "", gender: "male", dateOfBirth: "", classId: "", parentName: "", parentPhone: "", parentEmail: "", address: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { canManage, isTeacher } = useAuth();
  const canEnrol = canManage || isTeacher;

  const { data, isLoading } = useListStudents(institutionId,
    { classId: classFilter !== "all" ? parseInt(classFilter, 10) : undefined, search: search || undefined },
    { query: { queryKey: getListStudentsQueryKey(institutionId, { classId: classFilter !== "all" ? parseInt(classFilter, 10) : undefined, search: search || undefined }) } }
  );
  const { data: classData } = useListClasses(institutionId, {
    query: { queryKey: getListClassesQueryKey(institutionId) }
  });
  const createStudent = useCreateStudent();

  const students = data as Student[] | undefined;
  const classes = classData as SchoolClass[] | undefined;

  const handleCreate = () => {
    if (!form.admissionNumber || !form.fullName) {
      toast({ title: "Admission number and name are required", variant: "destructive" });
      return;
    }
    const payload: Record<string, unknown> = { admissionNumber: form.admissionNumber, fullName: form.fullName, gender: form.gender, isActive: true };
    if (form.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
    if (form.classId) payload.classId = parseInt(form.classId, 10);
    if (form.parentName) payload.parentName = form.parentName;
    if (form.parentPhone) payload.parentPhone = form.parentPhone;
    if (form.parentEmail) payload.parentEmail = form.parentEmail;
    if (form.address) payload.address = form.address;

    createStudent.mutate({ institutionId, data: payload as Parameters<typeof createStudent.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListStudentsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ admissionNumber: "", fullName: "", gender: "male", dateOfBirth: "", classId: "", parentName: "", parentPhone: "", parentEmail: "", address: "" });
        toast({ title: "Student enrolled" });
      },
      onError: () => toast({ title: "Failed to enrol student", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Students</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Students</h1>
            <p className="text-muted-foreground text-sm">{students?.length ?? 0} enrolled students</p>
          </div>
          {canEnrol && <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Enrol Student</Button>}
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name or admission no..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={classFilter} onValueChange={setClassFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All classes" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All classes</SelectItem>
              {classes?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.stream ? ` - ${c.stream}` : ""}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card className="border shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !students?.length ? (
            <div className="p-10 text-center text-muted-foreground">
              <User size={36} className="mx-auto opacity-30 mb-2" />
              <p>No students found</p>
              {canEnrol && <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Enrol first student</Button>}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Admission No.</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Class</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Parent Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map(s => (
                  <TableRow key={s.id} className="cursor-pointer hover:bg-muted/40">
                    <TableCell className="font-mono text-sm font-semibold text-primary">{s.admissionNumber}</TableCell>
                    <TableCell className="font-medium">{s.fullName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{(s as Record<string, unknown>).className as string ?? "-"}</TableCell>
                    <TableCell className="text-sm capitalize">{s.gender ?? "-"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.parentPhone ?? "-"}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${s.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                        {s.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Link href={`/institutions/${id}/school/students/${s.id}`}>
                        <Button variant="ghost" size="icon" className="h-7 w-7"><ChevronRight size={14} /></Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      {canEnrol && <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Enrol Student</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-96 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Admission No. *</Label>
                <Input placeholder="e.g. ADM001" value={form.admissionNumber} onChange={e => setForm(f => ({ ...f, admissionNumber: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input placeholder="Student name" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Gender</Label>
                <Select value={form.gender} onValueChange={v => setForm(f => ({ ...f, gender: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Class</Label>
                <Select value={form.classId} onValueChange={v => setForm(f => ({ ...f, classId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {classes?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.stream ? ` - ${c.stream}` : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Date of Birth</Label>
              <Input type="date" value={form.dateOfBirth} onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Parent/Guardian Name</Label>
                <Input placeholder="Parent name" value={form.parentName} onChange={e => setForm(f => ({ ...f, parentName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Parent Phone</Label>
                <Input placeholder="+254..." value={form.parentPhone} onChange={e => setForm(f => ({ ...f, parentPhone: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Parent Email</Label>
                <Input type="email" placeholder="parent@..." value={form.parentEmail} onChange={e => setForm(f => ({ ...f, parentEmail: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Address</Label>
                <Input placeholder="Home address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createStudent.isPending}>{createStudent.isPending ? "Saving..." : "Enrol Student"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>}
    </Layout>
  );
}
