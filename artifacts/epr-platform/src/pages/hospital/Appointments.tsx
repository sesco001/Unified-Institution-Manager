import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, Calendar, Clock } from "lucide-react";
import { useListAppointments, useCreateAppointment, useUpdateAppointment, useListPatients, useListDoctors } from "@workspace/api-client-react";
import { getListAppointmentsQueryKey, getListPatientsQueryKey, getListDoctorsQueryKey } from "@workspace/api-client-react";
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
import type { Appointment, Patient, Doctor } from "@workspace/api-client-react";

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  no_show: "bg-slate-100 text-slate-600",
};

const today = new Date().toISOString().split("T")[0];

export default function Appointments() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [dateFilter, setDateFilter] = useState(today);
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ patientId: "", doctorId: "", appointmentDate: today, appointmentTime: "09:00", type: "consultation", notes: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListAppointments(
    institutionId,
    { status: statusFilter !== "all" ? statusFilter : undefined, date: dateFilter || undefined },
    { query: { queryKey: getListAppointmentsQueryKey(institutionId, { status: statusFilter !== "all" ? statusFilter : undefined, date: dateFilter || undefined }) } }
  );
  const { data: patientData } = useListPatients(institutionId, {}, { query: { queryKey: getListPatientsQueryKey(institutionId, {}) } });
  const { data: doctorData } = useListDoctors(institutionId, {}, { query: { queryKey: getListDoctorsQueryKey(institutionId, {}) } });
  const createApt = useCreateAppointment();
  const updateApt = useUpdateAppointment();

  const appointments = data as Appointment[] | undefined;
  const patients = patientData as Patient[] | undefined;
  const doctors = doctorData as Doctor[] | undefined;

  const handleCreate = () => {
    if (!form.patientId || !form.doctorId || !form.appointmentDate || !form.appointmentTime) {
      toast({ title: "Patient, doctor, date, and time required", variant: "destructive" }); return;
    }
    const payload: Record<string, unknown> = {
      patientId: parseInt(form.patientId, 10),
      doctorId: parseInt(form.doctorId, 10),
      appointmentDate: form.appointmentDate,
      appointmentTime: form.appointmentTime,
      type: form.type,
    };
    if (form.notes) payload.notes = form.notes;
    createApt.mutate({ institutionId, data: payload as Parameters<typeof createApt.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ patientId: "", doctorId: "", appointmentDate: today, appointmentTime: "09:00", type: "consultation", notes: "" });
        toast({ title: "Appointment booked" });
      },
      onError: () => toast({ title: "Failed to book appointment", variant: "destructive" }),
    });
  };

  const handleStatusChange = (aptId: number, newStatus: string) => {
    updateApt.mutate({ institutionId, appointmentId: aptId, data: { status: newStatus } as Parameters<typeof updateApt.mutate>[0]["data"] }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListAppointmentsQueryKey(institutionId) }); toast({ title: "Status updated" }); },
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Appointments</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Appointments</h1>
            <p className="text-muted-foreground text-sm">{appointments?.length ?? 0} appointments found</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Book Appointment</Button>
        </div>

        <Card className="border shadow-sm">
          <CardContent className="p-4 flex gap-4 flex-wrap">
            <div className="min-w-44">
              <label className="text-xs text-muted-foreground mb-1 block">Date</label>
              <Input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} />
            </div>
            <div className="min-w-40">
              <label className="text-xs text-muted-foreground mb-1 block">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="no_show">No Show</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card className="border shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !appointments?.length ? (
            <div className="p-10 text-center text-muted-foreground">
              <Calendar size={36} className="mx-auto opacity-30 mb-2" />
              <p>No appointments found for the selected filters</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Doctor</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {appointments.map(apt => (
                  <TableRow key={apt.id}>
                    <TableCell>
                      <div className="font-medium text-sm">{apt.appointmentDate}</div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1"><Clock size={10} />{apt.appointmentTime}</div>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm">{(apt as Record<string, unknown>).patientName as string ?? "-"}</div>
                      <div className="text-xs font-mono text-muted-foreground">{(apt as Record<string, unknown>).patientNumber as string ?? ""}</div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">Dr. {(apt as Record<string, unknown>).doctorName as string ?? "-"}</div>
                      <div className="text-xs text-muted-foreground">{(apt as Record<string, unknown>).specialization as string ?? ""}</div>
                    </TableCell>
                    <TableCell className="capitalize text-sm">{apt.type.replace("_", " ")}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${statusColors[apt.status] ?? statusColors.scheduled}`}>{apt.status.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell>
                      {apt.status === "scheduled" && (
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" className="h-7 text-xs text-green-700 border-green-200" onClick={() => handleStatusChange(apt.id, "completed")}>Complete</Button>
                          <Button size="sm" variant="outline" className="h-7 text-xs text-red-700 border-red-200" onClick={() => handleStatusChange(apt.id, "cancelled")}>Cancel</Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Book Appointment</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Patient *</Label>
              <Select value={form.patientId} onValueChange={v => setForm(f => ({ ...f, patientId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                <SelectContent>
                  {patients?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.fullName} ({p.patientNumber})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Doctor *</Label>
              <Select value={form.doctorId} onValueChange={v => setForm(f => ({ ...f, doctorId: v }))}>
                <SelectTrigger><SelectValue placeholder="Select doctor" /></SelectTrigger>
                <SelectContent>
                  {doctors?.map(d => <SelectItem key={d.id} value={String(d.id)}>Dr. {d.fullName} - {d.specialization}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Date *</Label>
                <Input type="date" value={form.appointmentDate} onChange={e => setForm(f => ({ ...f, appointmentDate: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Time *</Label>
                <Input type="time" value={form.appointmentTime} onChange={e => setForm(f => ({ ...f, appointmentTime: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="consultation">Consultation</SelectItem>
                  <SelectItem value="follow_up">Follow Up</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                  <SelectItem value="routine_checkup">Routine Checkup</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Notes</Label>
              <Input placeholder="Additional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createApt.isPending}>{createApt.isPending ? "Booking..." : "Book Appointment"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
