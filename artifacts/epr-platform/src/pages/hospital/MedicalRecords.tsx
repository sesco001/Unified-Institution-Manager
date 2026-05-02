import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, FileText } from "lucide-react";
import { useListMedicalRecords, useCreateMedicalRecord, useListPatients, useListDoctors } from "@workspace/api-client-react";
import { getListMedicalRecordsQueryKey, getListPatientsQueryKey, getListDoctorsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { MedicalRecord, Patient, Doctor } from "@workspace/api-client-react";

export default function MedicalRecords() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [patientFilter, setPatientFilter] = useState("");
  const [form, setForm] = useState({ patientId: "", doctorId: "", diagnosis: "", symptoms: "", prescription: "", notes: "", followUpDate: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListMedicalRecords(
    institutionId,
    { patientId: patientFilter ? parseInt(patientFilter, 10) : undefined },
    { query: { queryKey: getListMedicalRecordsQueryKey(institutionId, { patientId: patientFilter ? parseInt(patientFilter, 10) : undefined }) } }
  );
  const { data: patientData } = useListPatients(institutionId, {}, { query: { queryKey: getListPatientsQueryKey(institutionId, {}) } });
  const { data: doctorData } = useListDoctors(institutionId, {}, { query: { queryKey: getListDoctorsQueryKey(institutionId, {}) } });
  const createRecord = useCreateMedicalRecord();

  const records = data as MedicalRecord[] | undefined;
  const patients = patientData as Patient[] | undefined;
  const doctors = doctorData as Doctor[] | undefined;

  const handleCreate = () => {
    if (!form.patientId || !form.doctorId || !form.diagnosis) { toast({ title: "Patient, doctor, and diagnosis required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { patientId: parseInt(form.patientId, 10), doctorId: parseInt(form.doctorId, 10), diagnosis: form.diagnosis };
    if (form.symptoms) payload.symptoms = form.symptoms;
    if (form.prescription) payload.prescription = form.prescription;
    if (form.notes) payload.notes = form.notes;
    if (form.followUpDate) payload.followUpDate = form.followUpDate;
    createRecord.mutate({ institutionId, data: payload as Parameters<typeof createRecord.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListMedicalRecordsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ patientId: "", doctorId: "", diagnosis: "", symptoms: "", prescription: "", notes: "", followUpDate: "" });
        toast({ title: "Medical record created" });
      },
      onError: () => toast({ title: "Failed to create record", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Medical Records</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Medical Records</h1>
            <p className="text-muted-foreground text-sm">Patient consultation records and prescriptions</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />New Record</Button>
        </div>

        <Card className="border shadow-sm">
          <CardContent className="p-4 flex gap-4 flex-wrap items-end">
            <div className="flex-1 max-w-xs">
              <label className="text-xs text-muted-foreground mb-1 block">Filter by Patient</label>
              <Select value={patientFilter} onValueChange={setPatientFilter}>
                <SelectTrigger><SelectValue placeholder="All patients" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All patients</SelectItem>
                  {patients?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {isLoading ? (
          <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-36" />)}</div>
        ) : !records?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <FileText size={40} className="mx-auto opacity-30 mb-3" />
            <p>No medical records found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {records.map(rec => (
              <Card key={rec.id} className="border shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold">{(rec as Record<string, unknown>).patientName as string ?? "Patient"}</h3>
                      <p className="text-xs text-muted-foreground">
                        Dr. {(rec as Record<string, unknown>).doctorName as string ?? "-"} · {new Date(rec.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {rec.followUpDate && <span className="text-xs bg-amber-100 text-amber-700 px-2 py-1 rounded">Follow up: {rec.followUpDate}</span>}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Diagnosis</p>
                      <p className="font-medium">{rec.diagnosis}</p>
                    </div>
                    {rec.symptoms && <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Symptoms</p>
                      <p>{rec.symptoms}</p>
                    </div>}
                    {rec.prescription && <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Prescription</p>
                      <p>{rec.prescription}</p>
                    </div>}
                    {rec.notes && <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Notes</p>
                      <p className="text-muted-foreground">{rec.notes}</p>
                    </div>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Medical Record</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-96 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Patient *</Label>
                <Select value={form.patientId} onValueChange={v => setForm(f => ({ ...f, patientId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{patients?.map(p => <SelectItem key={p.id} value={String(p.id)}>{p.fullName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Doctor *</Label>
                <Select value={form.doctorId} onValueChange={v => setForm(f => ({ ...f, doctorId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{doctors?.map(d => <SelectItem key={d.id} value={String(d.id)}>Dr. {d.fullName}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Diagnosis *</Label>
              <Textarea placeholder="Primary diagnosis..." value={form.diagnosis} onChange={e => setForm(f => ({ ...f, diagnosis: e.target.value }))} rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Symptoms</Label>
              <Input placeholder="Presenting symptoms..." value={form.symptoms} onChange={e => setForm(f => ({ ...f, symptoms: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Prescription</Label>
              <Textarea placeholder="Medications prescribed..." value={form.prescription} onChange={e => setForm(f => ({ ...f, prescription: e.target.value }))} rows={2} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input placeholder="Additional notes..." value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Follow-up Date</Label>
                <Input type="date" value={form.followUpDate} onChange={e => setForm(f => ({ ...f, followUpDate: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createRecord.isPending}>{createRecord.isPending ? "Saving..." : "Save Record"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
