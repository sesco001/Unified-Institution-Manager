import { useState } from "react";
import { useParams, Link } from "wouter";
import { Plus, ArrowLeft, Megaphone, Trash2 } from "lucide-react";
import { useListAnnouncements, useCreateAnnouncement, useDeleteAnnouncement } from "@workspace/api-client-react";
import { getListAnnouncementsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Layout } from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { Announcement } from "@workspace/api-client-react";

const audienceColors: Record<string, string> = {
  all: "bg-blue-100 text-blue-700",
  teachers: "bg-emerald-100 text-emerald-700",
  students: "bg-violet-100 text-violet-700",
  parents: "bg-amber-100 text-amber-700",
};

export default function Announcements() {
  const { id } = useParams<{ id: string }>();
  const institutionId = parseInt(id, 10);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", audience: "all", expiresAt: "" });
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data, isLoading } = useListAnnouncements(institutionId, {}, { query: { queryKey: getListAnnouncementsQueryKey(institutionId, {}) } });
  const createAnn = useCreateAnnouncement();
  const deleteAnn = useDeleteAnnouncement();

  const announcements = data as Announcement[] | undefined;

  const handleCreate = () => {
    if (!form.title || !form.content) { toast({ title: "Title and content required", variant: "destructive" }); return; }
    const payload: Record<string, unknown> = { title: form.title, content: form.content, audience: form.audience, isActive: true };
    if (form.expiresAt) payload.expiresAt = form.expiresAt;
    createAnn.mutate({ institutionId, data: payload as Parameters<typeof createAnn.mutate>[0]["data"] }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListAnnouncementsQueryKey(institutionId) });
        setShowCreate(false);
        setForm({ title: "", content: "", audience: "all", expiresAt: "" });
        toast({ title: "Announcement published" });
      },
      onError: () => toast({ title: "Failed to create announcement", variant: "destructive" }),
    });
  };

  const handleDelete = (annId: number) => {
    if (!confirm("Remove this announcement?")) return;
    deleteAnn.mutate({ institutionId, announcementId: annId }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getListAnnouncementsQueryKey(institutionId) }); toast({ title: "Announcement removed" }); },
    });
  };

  return (
    <Layout>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-2">
          <Link href={`/institutions/${id}`}><Button variant="ghost" size="sm" className="gap-1 text-muted-foreground"><ArrowLeft size={14} />Back</Button></Link>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm font-medium">Announcements</span>
        </div>

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-2xl font-bold">Announcements</h1>
            <p className="text-muted-foreground text-sm">Publish school-wide notices and updates</p>
          </div>
          <Button onClick={() => setShowCreate(true)}><Plus size={16} className="mr-2" />New Announcement</Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-32" />)}</div>
        ) : !announcements?.length ? (
          <div className="text-center py-14 text-muted-foreground">
            <Megaphone size={40} className="mx-auto opacity-30 mb-3" />
            <p>No announcements yet.</p>
            <Button className="mt-3" size="sm" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" />Create first announcement</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {announcements.map(ann => (
              <Card key={ann.id} className="border shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Megaphone size={16} className="text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{ann.title}</h3>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge className={`text-xs ${audienceColors[ann.audience] ?? audienceColors.all}`}>
                            For: {ann.audience}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{new Date(ann.createdAt).toLocaleDateString()}</span>
                          {(ann as Record<string, unknown>).createdByName && (
                            <span className="text-xs text-muted-foreground">by {(ann as Record<string, unknown>).createdByName as string}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDelete(ann.id)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed pl-12">{ann.content}</p>
                  {ann.expiresAt && <p className="text-xs text-orange-600 mt-2 pl-12">Expires: {ann.expiresAt}</p>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>New Announcement</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input placeholder="Announcement title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>Content *</Label>
              <Textarea placeholder="Write your announcement here..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} rows={4} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select value={form.audience} onValueChange={v => setForm(f => ({ ...f, audience: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Everyone</SelectItem>
                    <SelectItem value="teachers">Teachers</SelectItem>
                    <SelectItem value="students">Students</SelectItem>
                    <SelectItem value="parents">Parents</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Expires On</Label>
                <Input type="date" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createAnn.isPending}>{createAnn.isPending ? "Publishing..." : "Publish"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
