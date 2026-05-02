import { useState } from "react";
import { Link } from "wouter";
import { Plus, Search, Building2, School, Hospital, ShoppingCart, MoreHorizontal, ExternalLink, Trash2 } from "lucide-react";
import { useListInstitutions, useCreateInstitution, useDeleteInstitution } from "@workspace/api-client-react";
import { getListInstitutionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Institution } from "@workspace/api-client-react";

const typeConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  school: { label: "School", color: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: <School size={14} /> },
  hospital: { label: "Hospital", color: "bg-violet-100 text-violet-700 border-violet-200", icon: <Hospital size={14} /> },
  supermarket: { label: "Supermarket", color: "bg-orange-100 text-orange-700 border-orange-200", icon: <ShoppingCart size={14} /> },
  other: { label: "Other", color: "bg-slate-100 text-slate-700 border-slate-200", icon: <Building2 size={14} /> },
};

const educationSystemLabel: Record<string, { label: string; color: string }> = {
  cbc: { label: "CBC", color: "bg-teal-100 text-teal-700 border-teal-200" },
  "844": { label: "8-4-4", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
};

export default function Institutions() {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "", type: "school", code: "", educationSystem: "cbc",
    address: "", phone: "", email: ""
  });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListInstitutions(
    { type: typeFilter !== "all" ? typeFilter as "school" | "hospital" | "supermarket" | "other" : undefined, search: search || undefined },
    { query: { queryKey: getListInstitutionsQueryKey({ type: typeFilter !== "all" ? typeFilter as "school" | "hospital" | "supermarket" | "other" : undefined, search: search || undefined }) } }
  );
  const createInst = useCreateInstitution();
  const deleteInst = useDeleteInstitution();

  const institutions = data as Institution[] | undefined;

  const handleCreate = () => {
    if (!form.name || !form.type || !form.code) {
      toast({ title: "Missing fields", description: "Name, type, and code are required", variant: "destructive" });
      return;
    }
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      type: form.type,
      code: form.code.trim().toUpperCase(),
    };
    if (form.type === "school" && form.educationSystem) payload.educationSystem = form.educationSystem;
    if (form.address.trim()) payload.address = form.address.trim();
    if (form.phone.trim()) payload.phone = form.phone.trim();
    if (form.email.trim()) payload.email = form.email.trim();

    createInst.mutate({ data: payload as Parameters<typeof createInst.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListInstitutionsQueryKey() });
        setShowCreate(false);
        setForm({ name: "", type: "school", code: "", educationSystem: "cbc", address: "", phone: "", email: "" });
        toast({ title: "Institution created" });
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Code may already be in use.";
        toast({ title: "Failed to create institution", description: msg, variant: "destructive" });
      },
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    deleteInst.mutate({ institutionId: id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListInstitutionsQueryKey() });
        toast({ title: "Institution deleted" });
      },
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Institutions</h1>
            <p className="text-muted-foreground text-sm mt-0.5">Manage all registered institutions</p>
          </div>
          <Button data-testid="button-create-institution" onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-2" />Add Institution
          </Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              data-testid="input-search"
              placeholder="Search institutions..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="school">Schools</SelectItem>
              <SelectItem value="hospital">Hospitals</SelectItem>
              <SelectItem value="supermarket">Supermarkets</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : !institutions?.length ? (
          <div className="text-center py-16">
            <Building2 size={48} className="mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-muted-foreground font-medium">No institutions found</p>
            <Button className="mt-4" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Add first institution</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {institutions.map(inst => {
              const tc = typeConfig[inst.type] ?? typeConfig.other;
              const es = inst.educationSystem ? educationSystemLabel[inst.educationSystem] : null;
              return (
                <Card key={inst.id} data-testid={`card-institution-${inst.id}`} className="border shadow-sm hover:shadow-md transition-shadow group">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <span className="text-primary">{tc.icon}</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm leading-tight">{inst.name}</h3>
                          <p className="text-xs text-muted-foreground font-mono">{inst.code}</p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100">
                            <MoreHorizontal size={14} />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/institutions/${inst.id}`}><ExternalLink size={13} className="mr-2" />Open</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleDelete(inst.id, inst.name)} className="text-destructive">
                            <Trash2 size={13} className="mr-2" />Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    <div className="flex items-center gap-2 mb-3 flex-wrap">
                      <Badge className={`text-xs flex items-center gap-1 ${tc.color}`}>{tc.icon}{tc.label}</Badge>
                      {es && <Badge className={`text-xs font-semibold ${es.color}`}>{es.label}</Badge>}
                      {!inst.isActive && <Badge variant="outline" className="text-xs text-red-500">Inactive</Badge>}
                    </div>
                    {inst.address && <p className="text-xs text-muted-foreground mb-1 truncate">{inst.address}</p>}
                    {inst.phone && <p className="text-xs text-muted-foreground">{inst.phone}</p>}
                    <div className="mt-3 pt-3 border-t">
                      <Link href={`/institutions/${inst.id}`}>
                        <Button variant="ghost" size="sm" className="h-7 text-xs w-full">
                          Manage <ExternalLink size={11} className="ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Institution</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input data-testid="input-institution-name" placeholder="e.g. Greenfield Academy" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Type *</Label>
                <Select value={form.type} onValueChange={v => setForm(f => ({ ...f, type: v }))}>
                  <SelectTrigger data-testid="select-institution-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="school">School</SelectItem>
                    <SelectItem value="hospital">Hospital</SelectItem>
                    <SelectItem value="supermarket">Supermarket</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Code *</Label>
                <Input data-testid="input-institution-code" placeholder="e.g. GFA001" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
              </div>
            </div>

            {form.type === "school" && (
              <div className="space-y-1.5">
                <Label>Curriculum System *</Label>
                <Select value={form.educationSystem} onValueChange={v => setForm(f => ({ ...f, educationSystem: v }))}>
                  <SelectTrigger data-testid="select-education-system"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cbc">
                      <div className="flex flex-col text-left">
                        <span className="font-medium">CBC — Competency Based Curriculum</span>
                        <span className="text-xs text-muted-foreground">PP1-PP2 · Grade 1-6 · Grade 7-9 · Grade 10-12</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="844">
                      <div className="flex flex-col text-left">
                        <span className="font-medium">8-4-4 System</span>
                        <span className="text-xs text-muted-foreground">Std 1-8 · Form 1-4</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input placeholder="Physical address" value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input placeholder="+254..." value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Email</Label>
                <Input type="email" placeholder="info@..." value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button data-testid="button-submit-institution" onClick={handleCreate} disabled={createInst.isPending}>
              {createInst.isPending ? "Creating..." : "Create Institution"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
