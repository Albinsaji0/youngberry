import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Megaphone, Trash2 } from "lucide-react";

type Announcement = {
  id: string;
  title: string;
  body: string;
  audience: string;
  created_at: string;
};

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState<string>("all");
  const { toast } = useToast();

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = async () => {
    const { data, error } = await supabase
      .from("announcement")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      toast({ title: "Error loading announcements", variant: "destructive" });
      return;
    }

    setAnnouncements(data || []);
  };

  const handleCreate = async () => {
    if (!title || !body) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }

    const { error } = await supabase.from("announcement").insert({
      title,
      body,
      audience
    });

    if (error) {
      toast({ title: "Error creating announcement", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "create_announcement",
      entity_type: "announcement",
      metadata: { title, audience }
    });

    toast({ title: "Announcement created successfully" });
    setTitle("");
    setBody("");
    setAudience("all");
    loadAnnouncements();
  };

  const handleDelete = async (id: string, announcementTitle: string) => {
    const { error } = await supabase
      .from("announcement")
      .delete()
      .eq("id", id);

    if (error) {
      toast({ title: "Error deleting announcement", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "delete_announcement",
      entity_type: "announcement",
      entity_id: id,
      metadata: { title: announcementTitle }
    });

    toast({ title: "Announcement deleted" });
    loadAnnouncements();
  };

  const getAudienceBadgeVariant = (aud: string) => {
    switch (aud) {
      case "student": return "default";
      case "business": return "secondary";
      case "all": return "outline";
      default: return "secondary";
    }
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Megaphone className="h-8 w-8" />
          <h1 className="text-3xl font-bold">Announcements</h1>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create New Announcement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Announcement title..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                placeholder="Announcement message..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="audience">Audience</Label>
              <Select value={audience} onValueChange={setAudience}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  <SelectItem value="student">Students Only</SelectItem>
                  <SelectItem value="business">Businesses Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={handleCreate} className="w-full">
              <Megaphone className="h-4 w-4 mr-2" />
              Create Announcement
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Announcements ({announcements.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <div key={announcement.id} className="p-4 border rounded-lg space-y-2">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{announcement.title}</h3>
                        <Badge variant={getAudienceBadgeVariant(announcement.audience)}>
                          {announcement.audience}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {announcement.body}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(announcement.created_at), "MMM dd, yyyy 'at' HH:mm")}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(announcement.id, announcement.title)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
