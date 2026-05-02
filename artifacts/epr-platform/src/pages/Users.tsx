import { useState } from "react";
import { Search, Plus, Trash2, User } from "lucide-react";
import { useListUsers, useCreateUser, useDeleteUser, useListInstitutions } from "@workspace/api-client-react";
import { getListUsersQueryKey, getListInstitutionsQueryKey } from "@workspace/api-client-react";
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
import type { User as UserData, Institution } from "@workspace/api-client-react";

const roles = ["super_admin","admin","teacher","student","parent","doctor","nurse","receptionist","cashier"];

const roleBadge: Record<string, string> = {
  super_admin: "bg-red-100 text-red-700",
  admin: "bg-blue-100 text-blue-700",
  teacher: "bg-emerald-100 text-emerald-700",
  doctor: "bg-violet-100 text-violet-700",
  nurse: "bg-pink-100 text-pink-700",
  student: "bg-amber-100 text-amber-700",
  parent: "bg-orange-100 text-orange-700",
  receptionist: "bg-cyan-100 text-cyan-700",
  cashier: "bg-slate-100 text-slate-700",
};

export default function Users() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ username: "", fullName: "", email: "", password: "", role: "teacher", institutionId: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const listParams = { role: roleFilter !== "all" ? roleFilter : undefined, search: search || undefined };

  const { data, isLoading } = useListUsers(listParams, {
    query: { queryKey: getListUsersQueryKey(listParams) }
  });
  const { data: instData } = useListInstitutions({}, { query: { queryKey: getListInstitutionsQueryKey({}) } });
  const createUser = useCreateUser();
  const deleteUser = useDeleteUser();

  const users = data as UserData[] | undefined;
  const institutions = instData as Institution[] | undefined;

  const handleCreate = () => {
    if (!form.username || !form.fullName || !form.password || !form.role) {
      toast({ title: "Missing fields", description: "Username, full name, password and role are required.", variant: "destructive" });
      return;
    }
    const payload: Record<string, unknown> = {
      username: form.username.trim(),
      fullName: form.fullName.trim(),
      password: form.password,
      role: form.role,
    };
    if (form.email.trim()) payload.email = form.email.trim();
    if (form.institutionId) payload.institutionId = parseInt(form.institutionId, 10);

    createUser.mutate({ data: payload as Parameters<typeof createUser.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ["/api/users"] });
        setShowCreate(false);
        setForm({ username: "", fullName: "", email: "", password: "", role: "teacher", institutionId: "" });
        toast({ title: "User created successfully" });
      },
      onError: (err: unknown) => {
        const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Could not create user. Check that the username is unique.";
        toast({ title: "Failed to create user", description: msg, variant: "destructive" });
      },
    });
  };

  const handleDelete = (id: number, name: string) => {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    deleteUser.mutate({ userId: id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: ["/api/users"] });
        toast({ title: "User deleted" });
      },
      onError: () => toast({ title: "Failed to delete user", variant: "destructive" }),
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Users</h1>
            <p className="text-muted-foreground text-sm">Manage platform users and roles</p>
          </div>
          <Button data-testid="button-create-user" onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-2" />Add User
          </Button>
        </div>

        <div className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="w-40"><SelectValue placeholder="All roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              {roles.map(r => <SelectItem key={r} value={r}>{r.replace("_", " ")}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <Card className="border shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-4 space-y-3">{[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : !users?.length ? (
            <div className="p-10 text-center text-muted-foreground">
              <User size={36} className="mx-auto opacity-30 mb-2" />
              <p>No users found</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Institution</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.fullName}</TableCell>
                    <TableCell className="font-mono text-sm text-muted-foreground">@{u.username}</TableCell>
                    <TableCell>
                      <Badge className={`text-xs capitalize ${roleBadge[u.role] ?? "bg-slate-100 text-slate-700"}`}>
                        {u.role.replace("_", " ")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {institutions?.find(i => i.id === u.institutionId)?.name ?? (u.institutionId ? `#${u.institutionId}` : "Platform-wide")}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.email ?? "—"}</TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive opacity-60 hover:opacity-100" onClick={() => handleDelete(u.id, u.fullName)}>
                        <Trash2 size={13} />
                      </Button>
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
          <DialogHeader>
            <DialogTitle>Add New User</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Username *</Label>
                <Input
                  data-testid="input-username"
                  placeholder="e.g. jdoe"
                  value={form.username}
                  onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Full Name *</Label>
                <Input
                  data-testid="input-fullname"
                  placeholder="e.g. John Doe"
                  value={form.fullName}
                  onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="john@school.ac.ke"
                value={form.email}
                onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>Password *</Label>
              <Input
                type="password"
                placeholder="Min 6 characters"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="new-password"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Role *</Label>
                <Select value={form.role} onValueChange={v => setForm(f => ({ ...f, role: v }))}>
                  <SelectTrigger data-testid="select-role"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {roles.map(r => (
                      <SelectItem key={r} value={r}>{r.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase())}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Institution</Label>
                <Select value={form.institutionId} onValueChange={v => setForm(f => ({ ...f, institutionId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Platform-wide" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Platform-wide</SelectItem>
                    {institutions?.map(i => (
                      <SelectItem key={i.id} value={String(i.id)}>{i.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button
              data-testid="button-submit-user"
              onClick={handleCreate}
              disabled={createUser.isPending}
            >
              {createUser.isPending ? "Creating..." : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
