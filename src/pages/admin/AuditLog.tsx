import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Activity } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type AuditEntry = {
  id: string;
  admin_user_id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  metadata: any;
  created_at: string;
  admin_email?: string;
};

export default function AdminAuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [filteredEntries, setFilteredEntries] = useState<AuditEntry[]>([]);
  const [actionFilter, setActionFilter] = useState<string>("all");
  const { toast } = useToast();

  useEffect(() => {
    loadAuditLog();
  }, []);

  useEffect(() => {
    filterEntries();
  }, [entries, actionFilter]);

  const loadAuditLog = async () => {
    const { data, error } = await supabase
      .from("audit_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      toast({ title: "Error loading audit log", variant: "destructive" });
      return;
    }

    // Fetch admin emails
    const adminIds = [...new Set(data.map(e => e.admin_user_id))];
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, email")
      .in("user_id", adminIds);

    const emailMap = new Map(profiles?.map(p => [p.user_id, p.email]) || []);

    const enrichedData = data.map(entry => ({
      ...entry,
      admin_email: emailMap.get(entry.admin_user_id) || "Unknown"
    }));

    setEntries(enrichedData);
  };

  const filterEntries = () => {
    if (actionFilter === "all") {
      setFilteredEntries(entries);
    } else {
      setFilteredEntries(entries.filter(e => e.action_type === actionFilter));
    }
  };

  const getActionBadgeVariant = (action: string) => {
    if (action.includes("suspend") || action.includes("pause") || action.includes("delete") || action.includes("reject")) {
      return "destructive";
    }
    if (action.includes("create") || action.includes("activate") || action.includes("link")) {
      return "default";
    }
    return "secondary";
  };

  const formatActionType = (action: string) => {
    return action
      .split("_")
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <AdminPageHeader title="Audit Log" subtitle="View all administrative actions" />

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-full md:w-64">
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="suspend_user">Suspend User</SelectItem>
                <SelectItem value="unsuspend_user">Unsuspend User</SelectItem>
                <SelectItem value="pause_deal">Pause Deal</SelectItem>
                <SelectItem value="resume_deal">Resume Deal</SelectItem>
                <SelectItem value="feature_deal">Feature Deal</SelectItem>
                <SelectItem value="unfeature_deal">Unfeature Deal</SelectItem>
                <SelectItem value="create_category">Create Category</SelectItem>
                <SelectItem value="update_global_settings">Update Settings</SelectItem>
                <SelectItem value="create_lead">Create Lead</SelectItem>
                <SelectItem value="update_lead">Update Lead</SelectItem>
                <SelectItem value="change_lead_stage">Change Lead Stage</SelectItem>
                <SelectItem value="set_lead_followup">Set Lead Follow-up</SelectItem>
                <SelectItem value="reject_lead">Reject Lead</SelectItem>
                <SelectItem value="toggle_onboarding_task">Toggle Onboarding Task</SelectItem>
                <SelectItem value="link_lead_to_business">Link Lead to Business</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Activity Log ({filteredEntries.length} entries)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredEntries.map((entry) => (
                <div key={entry.id} className="flex items-start gap-4 p-4 border rounded-lg">
                  <Activity className="h-5 w-5 text-muted-foreground mt-1" />
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={getActionBadgeVariant(entry.action_type)}>
                        {formatActionType(entry.action_type)}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {entry.entity_type}
                      </span>
                    </div>
                    <p className="text-sm">
                      <span className="font-medium">{entry.admin_email}</span>
                      {" "}
                      {entry.action_type.includes("suspend") && !entry.action_type.includes("unsuspend") && "suspended"}
                      {entry.action_type.includes("unsuspend") && "unsuspended"}
                      {entry.action_type.includes("pause") && "paused"}
                      {entry.action_type.includes("resume") && "resumed"}
                      {entry.action_type.includes("feature") && !entry.action_type.includes("unfeature") && "featured"}
                      {entry.action_type.includes("unfeature") && "unfeatured"}
                      {entry.action_type === "create_lead" && "created lead"}
                      {entry.action_type === "update_lead" && "updated lead"}
                      {entry.action_type === "change_lead_stage" && "changed stage of"}
                      {entry.action_type === "set_lead_followup" && "set follow-up for"}
                      {entry.action_type === "reject_lead" && "rejected lead"}
                      {entry.action_type === "toggle_onboarding_task" && "toggled onboarding task for"}
                      {entry.action_type === "link_lead_to_business" && "linked lead to business"}
                      {entry.action_type === "create_category" && "created category"}
                      {entry.action_type.includes("update") && entry.action_type !== "update_lead" && "updated"}
                      {entry.action_type.includes("delete") && "deleted"}
                      {" "}
                      {entry.metadata?.name || entry.metadata?.lead_name || entry.metadata?.email || entry.metadata?.deal_title || "an item"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(entry.created_at), "MMM dd, yyyy 'at' HH:mm")}
                    </p>
                    {entry.metadata?.reason && (
                      <p className="text-sm text-muted-foreground">
                        Reason: {entry.metadata.reason}
                      </p>
                    )}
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
