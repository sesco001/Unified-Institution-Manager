import { useState } from "react";
import { useParams, Link } from "wouter";
import { ArrowLeft, CheckCircle2, XCircle, Clock, MinusCircle, Save } from "lucide-react";
import { useListClasses, useListStudents, useListAttendance, useMarkAttendance } from "@workspace/api-client-react";
import { getListClassesQueryKey, getListStudentsQueryKey, getListAttendanceQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import type { SchoolClass, Student, Attendance } from "@workspace/api-client-react";

type AttendanceStatus = "present" | "absent" | "late" | "excused";

const statusConfig: Record<AttendanceStatus, { label: string; color: string; icon: React.ReactNode }> = {
  present: { label: "Present", color: "bg-green-100 text-green-700 border-green-200", icon: <CheckCircle2 size={14} /> },
  absent: { label: "Absent", color: "bg-red-100 text-red-700 border-red-200", icon: <XCircle size={14} /> },
  late: { label: "Late", color: "bg-amber-100 text-amber-700 border-amber-200", icon: <Clock size={14} /> },
  excused: { label: "Excused", color: "bg-blue-100 text-blue-700 border-blue-200", icon: <MinusCircle size={14} /> },
};

export default function Attendance() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const today = new Date().toISOString().split("T")[0];
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDate, setSelectedDate] = useState(today);
  const [attendanceMap, setAttendanceMap] = useState<Record<number, AttendanceStatus>>({});
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: classData } = useListClasses(institutionId, { query: { queryKey: getListClassesQueryKey(institutionId) } });
  const { data: studentData, isLoading: studentsLoading } = useListStudents(
    institutionId,
    { classId: selectedClass ? parseInt(selectedClass, 10) : undefined },
    { query: { enabled: !!selectedClass, queryKey: getListStudentsQueryKey(institutionId, { classId: selectedClass ? parseInt(selectedClass, 10) : undefined }) } }
  );
  const { data: existingAtt } = useListAttendance(
    institutionId,
    { classId: selectedClass ? parseInt(selectedClass, 10) : undefined, date: selectedDate },
    {
      query: {
        enabled: !!selectedClass && !!selectedDate,
        queryKey: getListAttendanceQueryKey(institutionId, { classId: selectedClass ? parseInt(selectedClass, 10) : undefined, date: selectedDate }),
        onSuccess: (data: unknown) => {
          const att = data as Attendance[];
          const map: Record<number, AttendanceStatus> = {};
          att.forEach(a => { map[a.studentId] = a.status as AttendanceStatus; });
          setAttendanceMap(map);
        }
      }
    }
  );
  const markAtt = useMarkAttendance();

  const { user, isTeacher } = useAuth();
  const allClasses = classData as SchoolClass[] | undefined;
  const classes = isTeacher && user?.id
    ? allClasses?.filter(c => (c as SchoolClass & { teacherId?: number | null }).teacherId === user.id)
    : allClasses;
  const students = studentData as Student[] | undefined;

  const setStatus = (studentId: number, status: AttendanceStatus) => {
    setAttendanceMap(prev => ({ ...prev, [studentId]: status }));
  };

  const markAll = (status: AttendanceStatus) => {
    if (!students) return;
    const map: Record<number, AttendanceStatus> = {};
    students.forEach(s => { map[s.id] = status; });
    setAttendanceMap(map);
  };

  const handleSave = () => {
    if (!selectedClass) { toast({ title: "Select a class first", variant: "destructive" }); return; }
    if (!students?.length) { toast({ title: "No students in class", variant: "destructive" }); return; }

    const records = students.map(s => ({
      studentId: s.id,
      status: attendanceMap[s.id] ?? "absent",
    }));

    markAtt.mutate({
      institutionId,
      data: { classId: parseInt(selectedClass, 10), date: selectedDate, records }
    }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAttendanceQueryKey(institutionId) });
        toast({ title: "Attendance saved" });
      },
      onError: () => toast({ title: "Failed to save attendance", variant: "destructive" }),
    });
  };

  const presentCount = students?.filter(s => (attendanceMap[s.id] ?? "absent") === "present").length ?? 0;
  const absentCount = students?.filter(s => (attendanceMap[s.id] ?? "absent") === "absent").length ?? 0;

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Attendance</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Attendance Register</h1>
            <p className="text-muted-foreground text-sm">Mark daily student attendance</p>
          </div>
          <Button onClick={handleSave} disabled={markAtt.isPending || !selectedClass}>
            <Save size={16} className="mr-2" />{markAtt.isPending ? "Saving..." : "Save Attendance"}
          </Button>
        </div>

        {/* Filters */}
        <Card className="border shadow-sm">
          <CardContent className="p-4 flex gap-4 flex-wrap">
            <div className="flex-1 min-w-40">
              <label className="text-xs text-muted-foreground mb-1 block">Class</label>
              <Select value={selectedClass} onValueChange={v => { setSelectedClass(v); setAttendanceMap({}); }}>
                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                <SelectContent>
                  {classes?.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}{c.stream ? ` - ${c.stream}` : ""}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-44">
              <label className="text-xs text-muted-foreground mb-1 block">Date</label>
              <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-1 focus:ring-ring" />
            </div>
            {students && students.length > 0 && (
              <div className="flex items-end gap-2">
                <Button variant="outline" size="sm" onClick={() => markAll("present")} className="text-green-700 border-green-200 hover:bg-green-50">All Present</Button>
                <Button variant="outline" size="sm" onClick={() => markAll("absent")} className="text-red-700 border-red-200 hover:bg-red-50">All Absent</Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary badges */}
        {students && students.length > 0 && (
          <div className="flex gap-3 flex-wrap">
            <Badge className="bg-green-100 text-green-700 px-3 py-1.5">Present: {presentCount}</Badge>
            <Badge className="bg-red-100 text-red-700 px-3 py-1.5">Absent: {absentCount}</Badge>
            <Badge className="bg-slate-100 text-slate-700 px-3 py-1.5">Total: {students.length}</Badge>
          </div>
        )}

        {/* Student list */}
        {!selectedClass ? (
          <p className="text-center text-muted-foreground py-10">Select a class to start marking attendance</p>
        ) : studentsLoading ? (
          <div className="space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-14" />)}</div>
        ) : !students?.length ? (
          <p className="text-center text-muted-foreground py-10">No students in this class</p>
        ) : (
          <div className="space-y-2">
            {students.map((s, idx) => {
              const status = attendanceMap[s.id] ?? "absent";
              return (
                <Card key={s.id} className={`border transition-all ${status === "present" ? "border-green-200 bg-green-50/30" : status === "absent" ? "border-red-200 bg-red-50/30" : status === "late" ? "border-amber-200 bg-amber-50/30" : "border-blue-200 bg-blue-50/30"}`}>
                  <CardContent className="p-3 flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-6 text-right">{idx + 1}.</span>
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-bold text-primary flex-shrink-0">
                      {s.fullName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{s.fullName}</p>
                      <p className="text-xs text-muted-foreground font-mono">{s.admissionNumber}</p>
                    </div>
                    <div className="flex gap-1.5 flex-wrap justify-end">
                      {(["present","absent","late","excused"] as AttendanceStatus[]).map(st => (
                        <button key={st} onClick={() => setStatus(s.id, st)}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${status === st ? statusConfig[st].color : "bg-white text-muted-foreground border-border hover:border-slate-300"}`}>
                          {statusConfig[st].icon}{statusConfig[st].label}
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
