import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, Stethoscope } from "lucide-react";
import { useListDoctors, useCreateDoctor } from "@workspace/api-client-react";
import { getListDoctorsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Doctor } from "@workspace/api-client-react";

export default function Doctors() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ fullName: "", specialization: "", qualification: "", phone: "", email: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListDoctors(institutionId, {}, { query: { queryKey: getListDoctorsQueryKey(institutionId, {}) } });
  const createDoctor = useCreateDoctor();
  const doctors = data as Doctor[] | undefined;

  const handleCreate = () => {
    if (!form.fullName || !form.specialization) { toast({ title: "Name and specialization required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { fullName: form.fullName, specialization: form.specialization, isAvailable: true };
    if (form.qualification) payload.qualification = form.qualification;
    if (form.phone) payload.phone = form.phone;
    if (form.email) payload.email = form.email;
    createDoctor.mutate({ institutionId, data: payload as Parameters<typeof createDoctor.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListDoctorsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ fullName: "", specialization: "", qualification: "", phone: "", email: "" });
        toast({ title: "Doctor added" });
      },
      onError: () => toast({ title: "Failed to add doctor", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Doctors</span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Doctors</h1>
            <p className="text-muted-foreground text-sm">{doctors?.length ?? 0} doctors on roster</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />Add Doctor</Button>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : !doctors?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <Stethoscope size={40} className="mx-auto opacity-30 mb-2" />
            <p>No doctors yet.</p>
            <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Add first doctor</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {doctors.map(doc => (
              <Card key={doc.id} className="border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-full bg-violet-100 flex items-center justify-center flex-shrink-0">
                      <Stethoscope size={18} className="text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-sm">Dr. {doc.fullName}</h3>
                      <p className="text-xs text-muted-foreground">{doc.specialization}</p>
                      {doc.qualification && <p className="text-xs text-muted-foreground mt-0.5">{doc.qualification}</p>}
                      <div className="flex gap-2 mt-2">
                        <Badge className={`text-xs ${doc.isAvailable ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                          {doc.isAvailable ? "Available" : "Unavailable"}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono">{doc.employeeId}</span>
                      </div>
                      {doc.phone && <p className="text-xs text-muted-foreground mt-1">{doc.phone}</p>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Doctor</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <Input placeholder="Dr. Jane Smith" value={form.fullName} onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Specialization *</Label>
              <Input placeholder="e.g. Cardiology, General" value={form.specialization} onChange={e => setForm(f => ({ ...f, specialization: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Qualification</Label>
              <Input placeholder="e.g. MBChB, MD" value={form.qualification} onChange={e => setForm(f => ({ ...f, qualification: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input placeholder="+254..." value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" placeholder="dr@..." value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createDoctor.isPending}>{createDoctor.isPending ? "Saving..." : "Add Doctor"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
