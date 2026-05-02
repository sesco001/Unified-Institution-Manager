import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, Users, Trash2, Sparkles, BookOpen } from "lucide-react";
import { useListClasses, useCreateClass, useDeleteClass, useListUsers, useGetInstitution } from "@workspace/api-client-react";
import { getListClassesQueryKey, getListUsersQueryKey, getGetInstitutionQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { SchoolClass, User, Institution } from "@workspace/api-client-react";

type ClassWithMeta = SchoolClass & { studentCount: number; teacherName: string | null };

const CBC_LEVELS = [
  { level: "pre_primary",       label: "Pre-Primary",       classes: ["PP1", "PP2"] },
  { level: "lower_primary",     label: "Lower Primary",      classes: ["Grade 1", "Grade 2", "Grade 3"] },
  { level: "upper_primary",     label: "Upper Primary",      classes: ["Grade 4", "Grade 5", "Grade 6"] },
  { level: "junior_secondary",  label: "Junior Secondary",   classes: ["Grade 7", "Grade 8", "Grade 9"] },
  { level: "senior_secondary",  label: "Senior Secondary",   classes: ["Grade 10", "Grade 11", "Grade 12"] },
];

const EAA_LEVELS = [
  { level: "primary",   label: "Primary School",    classes: ["Std 1", "Std 2", "Std 3", "Std 4", "Std 5", "Std 6", "Std 7", "Std 8"] },
  { level: "secondary", label: "Secondary School",  classes: ["Form 1", "Form 2", "Form 3", "Form 4"] },
];

const LEVEL_COLOR: Record<string, string> = {
  pre_primary:      "bg-pink-100 text-pink-700",
  lower_primary:    "bg-green-100 text-green-700",
  upper_primary:    "bg-emerald-100 text-emerald-700",
  junior_secondary: "bg-blue-100 text-blue-700",
  senior_secondary: "bg-violet-100 text-violet-700",
  primary:          "bg-amber-100 text-amber-700",
  secondary:        "bg-indigo-100 text-indigo-700",
};

const LEVEL_LABEL: Record<string, string> = {
  pre_primary:      "Pre-Primary",
  lower_primary:    "Lower Primary",
  upper_primary:    "Upper Primary",
  junior_secondary: "Junior Secondary",
  senior_secondary: "Senior Secondary",
  primary:          "Primary",
  secondary:        "Secondary",
};

export default function Classes() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [showQuickSetup, setShowQuickSetup] = useState(false);
  const [form, setForm] = useState({ name: "", stream: "", curriculumLevel: "", teacherId: "" });
  const [filterLevel, setFilterLevel] = useState("all");
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: instData } = useGetInstitution(institutionId, {
    query: { enabled: !!institutionId, queryKey: getGetInstitutionQueryKey(institutionId) }
  });
  const { data, isLoading } = useListClasses(institutionId, { query: { queryKey: getListClassesQueryKey(institutionId) } });
  const { data: teacherData } = useListUsers(
    { institutionId, role: "teacher" },
    { query: { queryKey: getListUsersQueryKey({ institutionId, role: "teacher" }) } }
  );
  const createClass = useCreateClass();
  const deleteClass = useDeleteClass();

  const institution = instData as Institution | undefined;
  const educationSystem = institution?.educationSystem ?? "cbc";
  const levels = educationSystem === "844" ? EAA_LEVELS : CBC_LEVELS;
  const classes = data as ClassWithMeta[] | undefined;
  const teachers = teacherData as User[] | undefined;

  const filteredClasses = filterLevel === "all"
    ? classes
    : classes?.filter(c => c.curriculumLevel === filterLevel);

  const handleCreate = () => {
    if (!form.name.trim()) { toast({ title: "Class name required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { name: form.name.trim() };
    if (form.stream.trim()) payload.stream = form.stream.trim();
    if (form.curriculumLevel) payload.curriculumLevel = form.curriculumLevel;
    if (form.teacherId) payload.teacherId = parseInt(form.teacherId, 10);
    createClass.mutate({ institutionId, data: payload as Parameters<typeof createClass.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListClassesQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ name: "", stream: "", curriculumLevel: "", teacherId: "" });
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

  const handleQuickSetup = async (levelDef: typeof levels[0]) => {
    toast({ title: `Setting up ${levelDef.label}...` });
    for (const className of levelDef.classes) {
      await new Promise<void>((resolve) => {
        createClass.mutate(
          { institutionId, data: { name: className, curriculumLevel: levelDef.level } as Parameters<typeof createClass.mutate>[0]["data"] },
          { onSuccess: () => resolve(), onError: () => resolve() }
        );
      });
    }
    qc.invalidateQueries({ queryKey: getListClassesQueryKey(institutionId) });
    setShowQuickSetup(false);
    toast({ title: `${levelDef.label} classes created`, description: levelDef.classes.join(", ") });
  };

  const systemLabel = educationSystem === "844" ? "8-4-4" : "CBC";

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
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">Classes</h1>
              <Badge className={`text-xs font-semibold ${educationSystem === "844" ? "bg-indigo-100 text-indigo-700" : "bg-teal-100 text-teal-700"}`}>
                {systemLabel} System
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm">{classes?.length ?? 0} classes registered</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowQuickSetup(true)}>
              <Sparkles size={15} className="mr-1.5" />Quick Setup
            </Button>
            <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Add Class</Button>
          </div>
        </div>

        {/* Level filter */}
        <div className="flex gap-2 flex-wrap">
          <Button variant={filterLevel === "all" ? "default" : "outline"} size="sm" onClick={() => setFilterLevel("all")}>All</Button>
          {levels.map(l => (
            <Button key={l.level} variant={filterLevel === l.level ? "default" : "outline"} size="sm" onClick={() => setFilterLevel(l.level)}>
              {l.label}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        ) : !filteredClasses?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <BookOpen size={36} className="mx-auto opacity-30 mb-2" />
            <p className="mb-1">No classes yet.</p>
            <p className="text-xs mb-4">Use Quick Setup to auto-create all {systemLabel} class levels.</p>
            <div className="flex gap-2 justify-center">
              <Button size="sm" variant="outline" onClick={() => setShowQuickSetup(true)}><Sparkles size={13} className="mr-1" />Quick Setup</Button>
              <Button size="sm" onClick={() => setShowCreate(true)}><Plus size={13} className="mr-1" />Add manually</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClasses.map(cls => (
              <Card key={cls.id} className="border shadow-sm hover:shadow-md transition-shadow group">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <h3 className="font-semibold">{cls.name}{cls.stream ? ` ${cls.stream}` : ""}</h3>
                      {cls.curriculumLevel && (
                        <Badge className={`text-xs mt-1 ${LEVEL_COLOR[cls.curriculumLevel] ?? "bg-slate-100 text-slate-700"}`}>
                          {LEVEL_LABEL[cls.curriculumLevel] ?? cls.curriculumLevel}
                        </Badge>
                      )}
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

      {/* Add Class Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Class</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Level *</Label>
              <Select value={form.curriculumLevel} onValueChange={v => {
                const levelDef = levels.find(l => l.level === v);
                setForm(f => ({ ...f, curriculumLevel: v, name: levelDef?.classes[0] ?? f.name }));
              }}>
                <SelectTrigger><SelectValue placeholder="Select level" /></SelectTrigger>
                <SelectContent>
                  {levels.map(l => <SelectItem key={l.level} value={l.level}>{l.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Class Name *</Label>
              {form.curriculumLevel ? (
                <Select value={form.name} onValueChange={v => setForm(f => ({ ...f, name: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                  <SelectContent>
                    {(levels.find(l => l.level === form.curriculumLevel)?.classes ?? []).map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input placeholder="e.g. Grade 7, Form 1, PP1" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              )}
            </div>
            <div className="space-y-1.5">
              <Label>Stream <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input placeholder="e.g. East, West, North" value={form.stream} onChange={e => setForm(f => ({ ...f, stream: e.target.value }))} />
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

      {/* Quick Setup Dialog */}
      <Dialog open={showQuickSetup} onOpenChange={setShowQuickSetup}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Quick Setup — {systemLabel} Classes</DialogTitle>
            <DialogDescription>
              Click a level to auto-create all its classes in one go.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {levels.map(l => {
              const existing = classes?.filter(c => c.curriculumLevel === l.level).length ?? 0;
              return (
                <div key={l.level} className="flex items-center justify-between p-3 rounded-lg border hover:border-primary/40 hover:bg-primary/5 transition-colors">
                  <div>
                    <p className="font-medium text-sm">{l.label}</p>
                    <p className="text-xs text-muted-foreground">{l.classes.join(" · ")}</p>
                    {existing > 0 && <p className="text-xs text-emerald-600 mt-0.5">{existing} class(es) already added</p>}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={createClass.isPending}
                    onClick={() => handleQuickSetup(l)}
                  >
                    <Plus size={13} className="mr-1" />Add All
                  </Button>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowQuickSetup(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
