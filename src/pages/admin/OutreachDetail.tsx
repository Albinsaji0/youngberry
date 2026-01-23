import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { format, formatDistanceToNow } from "date-fns";
import { useMerchantLead } from "@/hooks/useMerchantLead";
import {
  updateLead,
  addLeadActivity,
  changeLeadStage,
  setFollowUp,
  toggleOnboardingTask,
  rejectLead,
  linkLeadToBusiness,
} from "@/lib/outreach";
import { LeadStage, LEAD_STAGES, ACTIVITY_TYPES, ActivityType } from "@/types/crm";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Phone,
  Mail,
  Globe,
  Instagram,
  CalendarIcon,
  Clock,
  MapPin,
  User,
  Plus,
  CheckCircle2,
  Circle,
  MessageSquare,
  Building2,
  XCircle,
} from "lucide-react";

export default function AdminOutreachDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { lead, activities, tasks, loading, refetch } = useMerchantLead(id);

  // Dialogs
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showStageChange, setShowStageChange] = useState(false);

  // Form states
  const [activityType, setActivityType] = useState<ActivityType>("note");
  const [activityNote, setActivityNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>();
  const [followUpNote, setFollowUpNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [newStage, setNewStage] = useState<LeadStage | null>(null);
  const [stageNote, setStageNote] = useState("");

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading lead...</p>
      </div>
    );
  }

  if (!lead) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Lead not found</p>
      </div>
    );
  }

  // Handlers
  const handleAddActivity = async () => {
    if (!activityNote.trim()) {
      toast({ title: "Note is required", variant: "destructive" });
      return;
    }

    try {
      await addLeadActivity(lead.id, activityType, activityNote);
      toast({ title: "Activity added" });
      setShowAddActivity(false);
      setActivityNote("");
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to add activity", variant: "destructive" });
    }
  };

  const handleSetFollowUp = async () => {
    if (!followUpDate) return;

    try {
      await setFollowUp(lead.id, followUpDate.toISOString(), followUpNote || undefined);
      toast({ title: "Follow-up set" });
      setShowFollowUp(false);
      setFollowUpDate(undefined);
      setFollowUpNote("");
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to set follow-up", variant: "destructive" });
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      toast({ title: "Reason is required", variant: "destructive" });
      return;
    }

    try {
      await rejectLead(lead.id, rejectionReason, rejectionNotes || undefined);
      toast({ title: "Lead rejected" });
      setShowReject(false);
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to reject lead", variant: "destructive" });
    }
  };

  const handleStageChange = async () => {
    if (!newStage) return;

    try {
      await changeLeadStage(lead.id, newStage, stageNote || undefined);
      toast({ title: "Stage updated", description: `Moved to ${newStage}` });
      setShowStageChange(false);
      setNewStage(null);
      setStageNote("");
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to change stage", variant: "destructive" });
    }
  };

  const handleToggleTask = async (taskId: string, isCompleted: boolean) => {
    try {
      await toggleOnboardingTask(taskId, isCompleted);
      refetch();
    } catch (error) {
      toast({ title: "Error", description: "Failed to update task", variant: "destructive" });
    }
  };

  const completedTasksCount = tasks.filter((t) => t.is_completed).length;
  const progress = tasks.length > 0 ? (completedTasksCount / tasks.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {/* Back button */}
        <Button variant="ghost" size="sm" asChild>
          <Link to="/admin/outreach">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Outreach
          </Link>
        </Button>

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{lead.name}</h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={lead.stage === "rejected" ? "destructive" : "secondary"}>
                {lead.stage.replace("_", " ")}
              </Badge>
              {lead.lead_score > 0 && (
                <Badge variant="outline" className="bg-amber-50 text-amber-700">
                  Score: {lead.lead_score}
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAddActivity(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Activity
            </Button>
            <Button variant="outline" onClick={() => setShowFollowUp(true)}>
              <CalendarIcon className="h-4 w-4 mr-1" />
              Follow-up
            </Button>
            {lead.stage !== "rejected" && lead.stage !== "onboarded" && (
              <Button
                variant="outline"
                onClick={() => {
                  setNewStage(null);
                  setShowStageChange(true);
                }}
              >
                Change Stage
              </Button>
            )}
            {lead.stage !== "rejected" && (
              <Button variant="destructive" size="icon" onClick={() => setShowReject(true)}>
                <XCircle className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="activity">Activity ({activities.length})</TabsTrigger>
            {(lead.stage === "accepted" || lead.stage === "onboarded") && (
              <TabsTrigger value="onboarding">Onboarding ({completedTasksCount}/{tasks.length})</TabsTrigger>
            )}
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {lead.contact_name && (
                  <div className="flex items-center gap-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span>{lead.contact_name}</span>
                  </div>
                )}
                {lead.phone && (
                  <div className="flex items-center gap-2 text-sm">
                    <Phone className="h-4 w-4 text-muted-foreground" />
                    <a href={`tel:${lead.phone}`} className="hover:underline">{lead.phone}</a>
                  </div>
                )}
                {lead.email && (
                  <div className="flex items-center gap-2 text-sm">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    <a href={`mailto:${lead.email}`} className="hover:underline">{lead.email}</a>
                  </div>
                )}
                {lead.website && (
                  <div className="flex items-center gap-2 text-sm">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    <a href={lead.website} target="_blank" rel="noopener noreferrer" className="hover:underline">{lead.website}</a>
                  </div>
                )}
                {lead.instagram && (
                  <div className="flex items-center gap-2 text-sm">
                    <Instagram className="h-4 w-4 text-muted-foreground" />
                    <a href={`https://instagram.com/${lead.instagram.replace("@", "")}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {lead.instagram}
                    </a>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Business Details</CardTitle>
              </CardHeader>
              <CardContent className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Category</span>
                  <p className="capitalize">{lead.category || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Postcode Area</span>
                  <p>{lead.postcode_area || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Source</span>
                  <p>{lead.source || "—"}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Added</span>
                  <p>{format(new Date(lead.created_at), "PPP")}</p>
                </div>
              </CardContent>
            </Card>

            {lead.next_follow_up_at && (
              <Card>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-sm">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>Next follow-up: {format(new Date(lead.next_follow_up_at), "PPP")}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {lead.rejection_reason && (
              <Card className="border-destructive">
                <CardHeader>
                  <CardTitle className="text-base text-destructive">Rejection Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <p><strong>Reason:</strong> {lead.rejection_reason}</p>
                  {lead.rejection_notes && <p><strong>Notes:</strong> {lead.rejection_notes}</p>}
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Activity Tab */}
          <TabsContent value="activity" className="space-y-4">
            {activities.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  No activities yet. Add your first activity to start tracking.
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <Card key={activity.id}>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                          <MessageSquare className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs capitalize">
                              {activity.activity_type.replace("_", " ")}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(activity.created_at), { addSuffix: true })}
                            </span>
                          </div>
                          {activity.note && <p className="mt-1 text-sm">{activity.note}</p>}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Onboarding Tab */}
          {(lead.stage === "accepted" || lead.stage === "onboarded") && (
            <TabsContent value="onboarding" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Onboarding Progress</CardTitle>
                  <CardDescription>{completedTasksCount} of {tasks.length} tasks completed</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="space-y-2">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className={cn(
                          "flex items-center gap-3 p-3 rounded-lg border",
                          task.is_completed && "bg-green-50 border-green-200"
                        )}
                      >
                        <Checkbox
                          checked={task.is_completed}
                          onCheckedChange={(checked) => handleToggleTask(task.id, !!checked)}
                        />
                        <div className="flex-1">
                          <p className={cn(
                            "text-sm",
                            task.is_completed && "line-through text-muted-foreground"
                          )}>
                            {task.label}
                          </p>
                          {task.completed_at && (
                            <p className="text-xs text-muted-foreground">
                              Completed {format(new Date(task.completed_at), "MMM d, yyyy")}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>

        {/* Add Activity Dialog */}
        <Dialog open={showAddActivity} onOpenChange={setShowAddActivity}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Activity</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Activity Type</Label>
                <Select value={activityType} onValueChange={(v) => setActivityType(v as ActivityType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACTIVITY_TYPES.filter((t) => !["status_change", "followup_set"].includes(t.value)).map((type) => (
                      <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Note</Label>
                <Textarea
                  value={activityNote}
                  onChange={(e) => setActivityNote(e.target.value)}
                  placeholder="Describe what happened..."
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddActivity(false)}>Cancel</Button>
              <Button onClick={handleAddActivity}>Add Activity</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Follow-up Dialog */}
        <Dialog open={showFollowUp} onOpenChange={setShowFollowUp}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Follow-up</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !followUpDate && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {followUpDate ? format(followUpDate, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={followUpDate}
                      onSelect={setFollowUpDate}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>Note (optional)</Label>
                <Textarea
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  placeholder="Add a note..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowFollowUp(false)}>Cancel</Button>
              <Button onClick={handleSetFollowUp} disabled={!followUpDate}>Set Follow-up</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={showReject} onOpenChange={setShowReject}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Lead</DialogTitle>
              <DialogDescription>Mark this lead as rejected and record the reason.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Reason *</Label>
                <Input
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Not interested, Wrong contact, etc."
                />
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Textarea
                  value={rejectionNotes}
                  onChange={(e) => setRejectionNotes(e.target.value)}
                  placeholder="Additional details..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowReject(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleReject}>Reject Lead</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Stage Change Dialog */}
        <Dialog open={showStageChange} onOpenChange={setShowStageChange}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Change Stage</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>New Stage</Label>
                <Select value={newStage || ""} onValueChange={(v) => setNewStage(v as LeadStage)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select stage" />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_STAGES.filter((s) => s.value !== lead.stage && s.value !== "rejected").map((stage) => (
                      <SelectItem key={stage.value} value={stage.value}>{stage.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Note (optional)</Label>
                <Textarea
                  value={stageNote}
                  onChange={(e) => setStageNote(e.target.value)}
                  placeholder="Add a note about this change..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowStageChange(false)}>Cancel</Button>
              <Button onClick={handleStageChange} disabled={!newStage}>Change Stage</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
