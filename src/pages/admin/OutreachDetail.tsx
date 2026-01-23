import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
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
import { getErrorToast } from "@/lib/supabaseErrors";
import { LeadStage, LEAD_STAGES, ACTIVITY_TYPES, ActivityType } from "@/types/crm";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { OutreachDetailSkeleton } from "@/components/admin/OutreachLoadingState";
import { OutreachNotFound } from "@/components/admin/OutreachEmptyState";
import { OutreachErrorState } from "@/components/admin/OutreachErrorState";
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
  AlertCircle,
  Copy,
  ExternalLink,
  Link as LinkIcon,
  Search,
} from "lucide-react";

interface AdminUser {
  user_id: string;
  email: string;
}

interface BusinessOption {
  id: string;
  name: string;
}

export default function AdminOutreachDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { lead, activities, tasks, loading, error, refetch } = useMerchantLead(id);

  // Admin users list
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(true);

  // Business search
  const [businessSearchQuery, setBusinessSearchQuery] = useState("");
  const [businessResults, setBusinessResults] = useState<BusinessOption[]>([]);
  const [searchingBusinesses, setSearchingBusinesses] = useState(false);

  // Dialogs
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [showFollowUp, setShowFollowUp] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [showStageChange, setShowStageChange] = useState(false);
  const [showLinkBusiness, setShowLinkBusiness] = useState(false);

  // Form states
  const [activityType, setActivityType] = useState<ActivityType>("note");
  const [activityNote, setActivityNote] = useState("");
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>();
  const [followUpNote, setFollowUpNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectionNotes, setRejectionNotes] = useState("");
  const [newStage, setNewStage] = useState<LeadStage | null>(null);
  const [stageNote, setStageNote] = useState("");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);

  // Quick note input
  const [quickNote, setQuickNote] = useState("");
  const [addingQuickNote, setAddingQuickNote] = useState(false);

  // Fetch admin users
  useEffect(() => {
    const fetchAdmins = async () => {
      try {
        const { data: adminRoles } = await supabase
          .from("user_roles")
          .select("user_id")
          .eq("role", "admin");

        if (adminRoles && adminRoles.length > 0) {
          const adminIds = adminRoles.map((r) => r.user_id);
          const { data: profiles } = await supabase
            .from("profiles")
            .select("user_id, email")
            .in("user_id", adminIds);

          if (profiles) {
            setAdminUsers(profiles as AdminUser[]);
          }
        }
      } catch (error) {
        console.error("Failed to fetch admins:", error);
      } finally {
        setLoadingAdmins(false);
      }
    };

    fetchAdmins();
  }, []);

  // Search businesses
  const handleBusinessSearch = async (query: string) => {
    setBusinessSearchQuery(query);
    if (query.length < 2) {
      setBusinessResults([]);
      return;
    }

    setSearchingBusinesses(true);
    try {
      const { data } = await supabase
        .from("business")
        .select("id, name")
        .ilike("name", `%${query}%`)
        .limit(10);

      setBusinessResults((data as BusinessOption[]) || []);
    } catch (error) {
      console.error("Failed to search businesses:", error);
    } finally {
      setSearchingBusinesses(false);
    }
  };

  // Copy to clipboard helper
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: `${label} copied to clipboard` });
  };

  // Check if follow-up is overdue
  const isOverdue = lead?.next_follow_up_at && 
    isPast(new Date(lead.next_follow_up_at)) && 
    ["approached", "accepted"].includes(lead.stage);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/outreach">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Outreach
            </Link>
          </Button>
          <OutreachDetailSkeleton />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to="/admin/outreach">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Outreach
            </Link>
          </Button>
          <OutreachErrorState error={error} onRetry={refetch} />
        </div>
      </div>
    );
  }

  // Not found state
  if (!lead) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <OutreachNotFound />
        </div>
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
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleQuickNote = async () => {
    if (!quickNote.trim()) return;

    setAddingQuickNote(true);
    try {
      await addLeadActivity(lead.id, "note", quickNote);
      toast({ title: "Note added" });
      setQuickNote("");
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    } finally {
      setAddingQuickNote(false);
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
    } catch (err) {
      toast(getErrorToast(err));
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
      setRejectionReason("");
      setRejectionNotes("");
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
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
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleQuickStageChange = async (stage: LeadStage) => {
    if (stage === "rejected") {
      setShowReject(true);
      return;
    }

    try {
      await changeLeadStage(lead.id, stage);
      toast({ title: "Stage updated", description: `Moved to ${stage}` });
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleToggleTask = async (taskId: string, isCompleted: boolean) => {
    try {
      await toggleOnboardingTask(taskId, isCompleted);
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleAssignAdmin = async (adminId: string | null) => {
    try {
      await updateLead(lead.id, { assigned_admin_id: adminId });
      toast({ title: adminId ? "Admin assigned" : "Admin unassigned" });
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleLinkBusiness = async () => {
    if (!selectedBusinessId) return;

    try {
      await linkLeadToBusiness(lead.id, selectedBusinessId);
      toast({ title: "Business linked successfully" });
      setShowLinkBusiness(false);
      setSelectedBusinessId(null);
      setBusinessSearchQuery("");
      setBusinessResults([]);
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleCreateFromLead = () => {
    // Navigate to new business page with prefilled data via query params
    const params = new URLSearchParams();
    params.set("name", lead.name);
    if (lead.postcode_area) params.set("postcode", lead.postcode_area);
    if (lead.phone) params.set("phone", lead.phone);
    if (lead.email) params.set("email", lead.email);
    params.set("leadId", lead.id);
    
    navigate(`/admin/businesses/new?${params.toString()}`);
  };

  const completedTasksCount = tasks.filter((t) => t.is_completed).length;
  const progress = tasks.length > 0 ? (completedTasksCount / tasks.length) * 100 : 0;

  const getStageVariant = (stage: LeadStage) => {
    switch (stage) {
      case "rejected": return "destructive";
      case "onboarded": return "default";
      case "accepted": return "secondary";
      default: return "outline";
    }
  };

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
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold">{lead.name}</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant={getStageVariant(lead.stage)}>
                {lead.stage.replace("_", " ")}
              </Badge>
              {lead.lead_score > 0 && (
                <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                  Score: {lead.lead_score}
                </Badge>
              )}
              {isOverdue && (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Overdue
                </Badge>
              )}
              {lead.linked_business_id && (
                <Badge variant="outline" className="flex items-center gap-1 bg-green-50 text-green-700 border-green-200">
                  <Building2 className="h-3 w-3" />
                  Linked
                </Badge>
              )}
            </div>
          </div>

          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" onClick={() => setShowAddActivity(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Activity
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowFollowUp(true)}>
              <CalendarIcon className="h-4 w-4 mr-1" />
              Follow-up
            </Button>
            {lead.stage !== "rejected" && (
              <Button 
                variant="destructive" 
                size="sm"
                onClick={() => setShowReject(true)}
              >
                <XCircle className="h-4 w-4 mr-1" />
                Reject
              </Button>
            )}
          </div>
        </div>

        {/* Stage Controls */}
        {lead.stage !== "rejected" && lead.stage !== "onboarded" && (
          <Card>
            <CardContent className="pt-4">
              <Label className="text-sm text-muted-foreground mb-3 block">Move to Stage</Label>
              <div className="flex gap-2 flex-wrap">
                {lead.stage === "to_contact" && (
                  <Button size="sm" onClick={() => handleQuickStageChange("approached")}>
                    Mark Approached
                  </Button>
                )}
                {(lead.stage === "to_contact" || lead.stage === "approached") && (
                  <Button size="sm" variant="secondary" onClick={() => handleQuickStageChange("accepted")}>
                    Mark Accepted
                  </Button>
                )}
                {lead.stage === "accepted" && (
                  <Button size="sm" onClick={() => handleQuickStageChange("onboarded")}>
                    Mark Onboarded
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setNewStage(null);
                    setShowStageChange(true);
                  }}
                >
                  Other...
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="details">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="activity">Activity ({activities.length})</TabsTrigger>
            {(lead.stage === "accepted" || lead.stage === "onboarded") && (
              <TabsTrigger value="onboarding">
                Onboarding ({completedTasksCount}/{tasks.length})
              </TabsTrigger>
            )}
          </TabsList>

          {/* Details Tab */}
          <TabsContent value="details" className="space-y-4">
            {/* Contact Information */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Contact Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {lead.contact_name && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{lead.contact_name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => copyToClipboard(lead.contact_name!, "Name")}
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                {lead.phone && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <a href={`tel:${lead.phone}`} className="hover:underline">{lead.phone}</a>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => copyToClipboard(lead.phone!, "Phone")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                      >
                        <a href={`tel:${lead.phone}`}>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                {lead.email && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <a href={`mailto:${lead.email}`} className="hover:underline">{lead.email}</a>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => copyToClipboard(lead.email!, "Email")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                      >
                        <a href={`mailto:${lead.email}`}>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                {lead.website && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                      <a 
                        href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="hover:underline truncate max-w-[200px]"
                      >
                        {lead.website}
                      </a>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => copyToClipboard(lead.website!, "Website")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                      >
                        <a 
                          href={lead.website.startsWith("http") ? lead.website : `https://${lead.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                {lead.instagram && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Instagram className="h-4 w-4 text-muted-foreground" />
                      <a 
                        href={`https://instagram.com/${lead.instagram.replace("@", "")}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="hover:underline"
                      >
                        {lead.instagram}
                      </a>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => copyToClipboard(lead.instagram!, "Instagram")}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        asChild
                      >
                        <a 
                          href={`https://instagram.com/${lead.instagram.replace("@", "")}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
                {!lead.contact_name && !lead.phone && !lead.email && !lead.website && !lead.instagram && (
                  <p className="text-sm text-muted-foreground">No contact information available</p>
                )}
              </CardContent>
            </Card>

            {/* Assignment */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Assignment</CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={lead.assigned_admin_id || "unassigned"}
                  onValueChange={(v) => handleAssignAdmin(v === "unassigned" ? null : v)}
                  disabled={loadingAdmins}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Assign to admin..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {adminUsers.map((admin) => (
                      <SelectItem key={admin.user_id} value={admin.user_id}>
                        {admin.email}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Business Details */}
            <Card>
              <CardHeader className="pb-2">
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

            {/* Follow-up */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base flex items-center gap-2">
                  Follow-up
                  {isOverdue && (
                    <Badge variant="destructive" className="text-xs">Overdue</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lead.next_follow_up_at ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className={cn("h-4 w-4", isOverdue ? "text-destructive" : "text-muted-foreground")} />
                      <span className={isOverdue ? "text-destructive font-medium" : ""}>
                        {format(new Date(lead.next_follow_up_at), "PPP")}
                        {isOverdue && " (Overdue)"}
                      </span>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => setShowFollowUp(true)}>
                      Reschedule
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">No follow-up scheduled</span>
                    <Button size="sm" variant="outline" onClick={() => setShowFollowUp(true)}>
                      Schedule
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Link to Business */}
            {!lead.linked_business_id && (lead.stage === "accepted" || lead.stage === "onboarded") && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Link to Business</CardTitle>
                  <CardDescription>Connect this lead to a business account</CardDescription>
                </CardHeader>
                <CardContent className="flex gap-2 flex-wrap">
                  <Button onClick={() => setShowLinkBusiness(true)}>
                    <LinkIcon className="h-4 w-4 mr-2" />
                    Link Existing Business
                  </Button>
                  <Button variant="secondary" onClick={handleCreateFromLead}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create New Business
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Linked Business Info */}
            {lead.linked_business_id && (
              <Card className="border-green-200 bg-green-50/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-green-600" />
                    Linked Business
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" size="sm" asChild>
                    <Link to={`/admin/businesses/${lead.linked_business_id}`}>
                      View Business
                      <ExternalLink className="h-3 w-3 ml-2" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* Rejection Details */}
            {lead.rejection_reason && (
              <Card className="border-destructive/50 bg-destructive/5">
                <CardHeader className="pb-2">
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
            {/* Quick note input */}
            <Card>
              <CardContent className="pt-4">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a quick note..."
                    value={quickNote}
                    onChange={(e) => setQuickNote(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleQuickNote();
                      }
                    }}
                  />
                  <Button onClick={handleQuickNote} disabled={!quickNote.trim() || addingQuickNote}>
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>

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
                          <div className="flex items-center gap-2 flex-wrap">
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
                <CardHeader className="flex flex-row items-center justify-between">
                  <div>
                    <CardTitle className="text-base">Onboarding Progress</CardTitle>
                    <CardDescription>{completedTasksCount} of {tasks.length} tasks completed</CardDescription>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link to={`/admin/outreach/${lead.id}/onboarding`}>
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Full View
                    </Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="h-2 bg-muted rounded-full overflow-hidden mb-4">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="space-y-2">
                    {tasks.slice(0, 5).map((task) => (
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
                    {tasks.length > 5 && (
                      <Button variant="link" size="sm" className="w-full" asChild>
                        <Link to={`/admin/outreach/${lead.id}/onboarding`}>
                          View all {tasks.length} tasks
                        </Link>
                      </Button>
                    )}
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

        {/* Link Business Dialog */}
        <Dialog open={showLinkBusiness} onOpenChange={setShowLinkBusiness}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Link Existing Business</DialogTitle>
              <DialogDescription>Search and select a business to link to this lead.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Search Business</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={businessSearchQuery}
                    onChange={(e) => handleBusinessSearch(e.target.value)}
                    placeholder="Type business name..."
                    className="pl-9"
                  />
                </div>
              </div>

              {searchingBusinesses && (
                <p className="text-sm text-muted-foreground">Searching...</p>
              )}

              {businessResults.length > 0 && (
                <div className="space-y-1 max-h-[200px] overflow-y-auto">
                  {businessResults.map((biz) => (
                    <div
                      key={biz.id}
                      className={cn(
                        "p-3 rounded-lg border cursor-pointer hover:bg-muted/50 transition-colors",
                        selectedBusinessId === biz.id && "bg-primary/10 border-primary"
                      )}
                      onClick={() => setSelectedBusinessId(biz.id)}
                    >
                      <p className="text-sm font-medium">{biz.name}</p>
                    </div>
                  ))}
                </div>
              )}

              {businessSearchQuery.length >= 2 && businessResults.length === 0 && !searchingBusinesses && (
                <p className="text-sm text-muted-foreground">No businesses found</p>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowLinkBusiness(false);
                setSelectedBusinessId(null);
                setBusinessSearchQuery("");
                setBusinessResults([]);
              }}>
                Cancel
              </Button>
              <Button onClick={handleLinkBusiness} disabled={!selectedBusinessId}>
                Link Business
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
