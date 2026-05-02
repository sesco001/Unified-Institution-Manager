import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, Search, ArrowLeft, User, ChevronRight } from "lucide-react";
import { useListPatients, useRegisterPatient } from "@workspace/api-client-react";
import { getListPatientsQueryKey } from "@workspace/api-client-react";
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
import type { Patient } from "@workspace/api-client-react";

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  inpatient: "bg-red-100 text-red-700",
  outpatient: "bg-blue-100 text-blue-700",
  discharged: "bg-slate-100 text-slate-600",
};

export default function Patients() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fullName: "", gender: "male", dateOfBirth: "", phone: "", email: "", address: "", bloodGroup: "", allergies: "", emergencyContact: "", emergencyPhone: "", status: "active" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListPatients(
    institutionId,
    { status: statusFilter !== "all" ? statusFilter : undefined, search: search || undefined },
    { query: { queryKey: getListPatientsQueryKey(institutionId, { status: statusFilter !== "all" ? statusFilter : undefined, search: search || undefined }) } }
  );
  const registerPatient = useRegisterPatient();
  const patients = data as Patient[] | undefined;

  const handleCreate = () => {
    if (!form.fullName || !form.gender) { toast({ title: "Name and gender are required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { fullName: form.fullName, gender: form.gender, status: form.status };
    if (form.dateOfBirth) payload.dateOfBirth = form.dateOfBirth;
    if (form.phone) payload.phone = form.phone;
    if (form.email) payload.email = form.email;
    if (form.address) payload.address = form.address;
    if (form.bloodGroup) payload.bloodGroup = form.bloodGroup;
    if (form.allergies) payload.allergies = form.allergies;
    if (form.emergencyContact) payload.emergencyContact = form.emergencyContact;
    if (form.emergencyPhone) payload.emergencyPhone = form.emergencyPhone;

    registerPatient.mutate({ institutionId, data: payload as Parameters<typeof registerPatient.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListPatientsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ fullName: "", gender: "male", dateOfBirth: "", phone: "", email: "", address: "", bloodGroup: "", allergies: "", emergencyContact: "", emergencyPhone: "", status: "active" });
        toast({ title: "Patient registered" });
      },
      onError: () => toast({ title: "Failed to register patient", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Patients</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Patient Registry</h1>
            <p className="text-muted-foreground text-sm">{patients?.length ?? 0} patients registered</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Register Patient</Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search by name or patient no..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inpatient">Inpatient</SelectItem>
              <SelectItem value="outpatient">Outpatient</SelectItem>
              <SelectItem value="discharged">Discharged</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Card className="border shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-12" />)}</div>
          ) : !patients?.length ? (
            <div className="p-10 text-center text-muted-foreground">
              <User size={36} className="mx-auto opacity-30 mb-2" />
              <p>No patients found</p>
              <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Register first patient</Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Patient No.</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Blood Group</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients.map(p => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-sm font-semibold text-primary">{p.patientNumber}</TableCell>
                    <TableCell className="font-medium">{p.fullName}</TableCell>
                    <TableCell className="capitalize text-sm">{p.gender}</TableCell>
                    <TableCell className="text-sm">{p.bloodGroup ?? "-"}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{p.phone ?? "-"}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs ${statusColors[p.status] ?? statusColors.active}`}>{p.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <Link href={`/institutions/${id}/hospital/patients/${p.id}`}>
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

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Register Patient</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2 max-h-96 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <Label>Full Name *</Label>
                <Input placeholder="Patient full name" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Gender *</Label>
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
                <Label>Date of Birth</Label>
                <Input type="date" value={form.dateOfBirth} onChange={e => setForm(f => ({ ...f, dateOfBirth: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input placeholder="+254..." value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Blood Group</Label>
                <Select value={form.bloodGroup} onValueChange={v => setForm(f => ({ ...f, bloodGroup: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>
                    {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(bg => <SelectItem key={bg} value={bg}>{bg}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="outpatient">Outpatient</SelectItem>
                    <SelectItem value="inpatient">Inpatient</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5 col-span-2">
                <Label>Address</Label>
                <Input placeholder="Home address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Emergency Contact</Label>
                <Input placeholder="Name" value={form.emergencyContact} onChange={e => setForm(f => ({ ...f, emergencyContact: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Emergency Phone</Label>
                <Input placeholder="+254..." value={form.emergencyPhone} onChange={e => setForm(f => ({ ...f, emergencyPhone: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={registerPatient.isPending}>{registerPatient.isPending ? "Saving..." : "Register Patient"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
