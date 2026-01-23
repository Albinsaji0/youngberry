import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { format, formatDistanceToNow, isPast } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useMerchantLeads } from "@/hooks/useMerchantLeads";
import { addLeadActivity, setFollowUp, createLead } from "@/lib/outreach";
import { getErrorToast } from "@/lib/supabaseErrors";
import { MerchantLead, LeadStage, LEAD_STAGES, MerchantLeadInsert } from "@/types/crm";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { OutreachListSkeleton } from "@/components/admin/OutreachLoadingState";
import { OutreachEmptyState } from "@/components/admin/OutreachEmptyState";
import { OutreachErrorState } from "@/components/admin/OutreachErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  Search,
  Plus,
  Phone,
  CalendarIcon,
  Clock,
  MapPin,
  User,
  ExternalLink,
  AlertCircle,
  Loader2,
} from "lucide-react";

export default function AdminOutreach() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { toast } = useToast();

  // Read initial values from URL params
  const initialStage = (searchParams.get("stage") as LeadStage) || "to_contact";
  const initialOverdue = searchParams.get("overdue") === "true";

  // Filters
  const [activeStage, setActiveStage] = useState<LeadStage>(initialStage);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [postcodeFilter, setPostcodeFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [assignedFilter, setAssignedFilter] = useState<string>("all");
  const [overdueOnly, setOverdueOnly] = useState(initialOverdue);

  // Modals
  const [showNewLeadDialog, setShowNewLeadDialog] = useState(false);
  const [showFollowUpDialog, setShowFollowUpDialog] = useState(false);
  const [selectedLead, setSelectedLead] = useState<MerchantLead | null>(null);
  const [followUpDate, setFollowUpDate] = useState<Date | undefined>();
  const [followUpNote, setFollowUpNote] = useState("");

  // New lead form
  const [newLeadForm, setNewLeadForm] = useState<MerchantLeadInsert>({
    name: "",
    category: "",
    postcode_area: "",
    phone: "",
    email: "",
    source: "",
  });
  const [isCreating, setIsCreating] = useState(false);

  // Filter options
  const [postcodeOptions, setPostcodeOptions] = useState<string[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<string[]>([]);
  const [adminOptions, setAdminOptions] = useState<{ id: string; email: string }[]>([]);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Check if any filters are active
  const hasActiveFilters = debouncedSearch.length > 0 || 
    postcodeFilter !== "all" || 
    categoryFilter !== "all" || 
    assignedFilter !== "all" || 
    overdueOnly;

  // Fetch leads with pagination
  const { leads, loading, loadingMore, error, hasMore, totalCount, refetch, loadMore } = useMerchantLeads({
    stage: activeStage,
    search: debouncedSearch,
    postcode_area: postcodeFilter !== "all" ? postcodeFilter : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    assigned_admin_id: assignedFilter !== "all" ? assignedFilter : undefined,
    overdueOnly,
  });

  // Infinite scroll - intersection observer
  const loadMoreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadMore]);

  // Clear all filters
  const handleClearFilters = useCallback(() => {
    setSearchQuery("");
    setDebouncedSearch("");
    setPostcodeFilter("all");
    setCategoryFilter("all");
    setAssignedFilter("all");
    setOverdueOnly(false);
  }, []);

  // Load filter options
  useEffect(() => {
    const loadFilterOptions = async () => {
      // Get unique postcodes and categories from all leads
      const { data: allLeads } = await supabase
        .from("merchant_lead")
        .select("postcode_area, category");

      if (allLeads) {
        const postcodes = [...new Set(allLeads.map((l) => l.postcode_area).filter(Boolean))] as string[];
        const categories = [...new Set(allLeads.map((l) => l.category).filter(Boolean))] as string[];
        setPostcodeOptions(postcodes.sort());
        setCategoryOptions(categories.sort());
      }

      // Get admin users
      const { data: adminRoles } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "admin");

      if (adminRoles) {
        const adminIds = adminRoles.map((r) => r.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, email")
          .in("user_id", adminIds);

        if (profiles) {
          setAdminOptions(profiles.map((p) => ({ id: p.user_id, email: p.email })));
        }
      }
    };

    loadFilterOptions();
  }, []);

  // Quick action: Mark Contacted
  const handleMarkContacted = async (lead: MerchantLead) => {
    try {
      await addLeadActivity(lead.id, "visit", "Contacted merchant");
      toast({ title: "Marked as contacted", description: lead.name });
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  // Quick action: Set Follow-up
  const openFollowUpDialog = (lead: MerchantLead) => {
    setSelectedLead(lead);
    setFollowUpDate(lead.next_follow_up_at ? new Date(lead.next_follow_up_at) : undefined);
    setFollowUpNote("");
    setShowFollowUpDialog(true);
  };

  const handleSetFollowUp = async () => {
    if (!selectedLead || !followUpDate) return;

    try {
      await setFollowUp(selectedLead.id, followUpDate.toISOString(), followUpNote || undefined);
      toast({ title: "Follow-up set", description: `${selectedLead.name} - ${format(followUpDate, "PPP")}` });
      setShowFollowUpDialog(false);
      setSelectedLead(null);
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  // Create new lead
  const handleCreateLead = async () => {
    if (!newLeadForm.name.trim()) {
      toast({ title: "Name is required", variant: "destructive" });
      return;
    }

    setIsCreating(true);
    try {
      const lead = await createLead({
        ...newLeadForm,
        name: newLeadForm.name.trim(),
        category: newLeadForm.category || null,
        postcode_area: newLeadForm.postcode_area || null,
        phone: newLeadForm.phone || null,
        email: newLeadForm.email || null,
        source: newLeadForm.source || null,
      });

      toast({ title: "Lead created", description: lead.name });
      setShowNewLeadDialog(false);
      setNewLeadForm({ name: "", category: "", postcode_area: "", phone: "", email: "", source: "" });
      navigate(`/admin/outreach/${lead.id}`);
    } catch (err) {
      toast(getErrorToast(err));
    } finally {
      setIsCreating(false);
    }
  };

  // Stage badge color
  const getStageBadgeVariant = (stage: LeadStage) => {
    switch (stage) {
      case "to_contact":
        return "secondary";
      case "approached":
        return "default";
      case "accepted":
        return "default";
      case "onboarded":
        return "default";
      case "rejected":
        return "destructive";
      default:
        return "outline";
    }
  };

  // Count leads per stage
  const [stageCounts, setStageCounts] = useState<Record<LeadStage, number>>({
    to_contact: 0,
    approached: 0,
    accepted: 0,
    onboarded: 0,
    rejected: 0,
  });

  useEffect(() => {
    const loadCounts = async () => {
      const counts: Record<LeadStage, number> = {
        to_contact: 0,
        approached: 0,
        accepted: 0,
        onboarded: 0,
        rejected: 0,
      };

      for (const stage of LEAD_STAGES) {
        const { count } = await supabase
          .from("merchant_lead")
          .select("id", { count: "exact", head: true })
          .eq("stage", stage.value);
        counts[stage.value] = count || 0;
      }

      setStageCounts(counts);
    };

    loadCounts();
  }, [leads]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <AdminPageHeader title="Merchant Outreach" subtitle="Manage your sales pipeline" />

        {/* Stage Tabs */}
        <Tabs value={activeStage} onValueChange={(v) => setActiveStage(v as LeadStage)}>
          <TabsList className="grid w-full grid-cols-5">
            {LEAD_STAGES.map((stage) => (
              <TabsTrigger key={stage.value} value={stage.value} className="text-xs sm:text-sm">
                {stage.label}
                <Badge variant="outline" className="ml-1.5 text-xs">
                  {stageCounts[stage.value]}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Filters */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Filters</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, phone, or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filter dropdowns */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select value={postcodeFilter} onValueChange={setPostcodeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Postcode Area" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {postcodeOptions.map((p) => (
                    <SelectItem key={p} value={p}>{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {categoryOptions.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={assignedFilter} onValueChange={setAssignedFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Assigned To" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Admins</SelectItem>
                  {adminOptions.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.email}</SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <div className="flex items-center space-x-2">
                <Switch id="overdue" checked={overdueOnly} onCheckedChange={setOverdueOnly} />
                <Label htmlFor="overdue" className="text-sm">Overdue Only</Label>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lead List */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center justify-between">
              <span>
                {LEAD_STAGES.find((s) => s.value === activeStage)?.label}
                {!loading && (
                  <span className="text-muted-foreground font-normal ml-1">
                    ({leads.length}{totalCount > leads.length ? ` of ${totalCount}` : ""})
                  </span>
                )}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Error State */}
            {error && (
              <OutreachErrorState 
                error={error} 
                onRetry={refetch}
                compact
              />
            )}

            {/* Loading State */}
            {loading && !error && (
              <OutreachListSkeleton count={5} />
            )}

            {/* Empty State */}
            {!loading && !error && leads.length === 0 && (
              <OutreachEmptyState
                stage={activeStage}
                hasFilters={hasActiveFilters}
                onClearFilters={handleClearFilters}
                onAddLead={() => setShowNewLeadDialog(true)}
              />
            )}

            {/* Lead List */}
            {!loading && !error && leads.length > 0 && (
              <div className="space-y-3">
                {leads.map((lead) => (
                  <LeadListItem
                    key={lead.id}
                    lead={lead}
                    admins={adminOptions}
                    onMarkContacted={() => handleMarkContacted(lead)}
                    onSetFollowUp={() => openFollowUpDialog(lead)}
                    onOpen={() => navigate(`/admin/outreach/${lead.id}`)}
                  />
                ))}

                {/* Infinite scroll trigger */}
                {hasMore && (
                  <div ref={loadMoreRef} className="py-4 flex justify-center">
                    {loadingMore ? (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Loading more...</span>
                      </div>
                    ) : (
                      <Button variant="ghost" size="sm" onClick={loadMore}>
                        Load more
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Floating Add Button */}
        <Button
          className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
          size="icon"
          onClick={() => setShowNewLeadDialog(true)}
        >
          <Plus className="h-6 w-6" />
        </Button>

        {/* New Lead Dialog */}
        <Dialog open={showNewLeadDialog} onOpenChange={setShowNewLeadDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Lead</DialogTitle>
              <DialogDescription>Enter the merchant's details to add them to your pipeline.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Business Name *</Label>
                <Input
                  id="name"
                  value={newLeadForm.name}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, name: e.target.value })}
                  placeholder="e.g. Joe's Coffee"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Input
                    id="category"
                    value={newLeadForm.category || ""}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, category: e.target.value })}
                    placeholder="e.g. cafe"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="postcode">Postcode Area</Label>
                  <Input
                    id="postcode"
                    value={newLeadForm.postcode_area || ""}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, postcode_area: e.target.value })}
                    placeholder="e.g. M1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={newLeadForm.phone || ""}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, phone: e.target.value })}
                    placeholder="07xxx xxx xxx"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newLeadForm.email || ""}
                    onChange={(e) => setNewLeadForm({ ...newLeadForm, email: e.target.value })}
                    placeholder="owner@example.com"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="source">Source</Label>
                <Input
                  id="source"
                  value={newLeadForm.source || ""}
                  onChange={(e) => setNewLeadForm({ ...newLeadForm, source: e.target.value })}
                  placeholder="e.g. Walk-in, Referral, Google Maps"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowNewLeadDialog(false)}>Cancel</Button>
              <Button onClick={handleCreateLead} disabled={isCreating}>
                {isCreating ? "Creating..." : "Create Lead"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Follow-up Dialog */}
        <Dialog open={showFollowUpDialog} onOpenChange={setShowFollowUpDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Set Follow-up</DialogTitle>
              <DialogDescription>Schedule a follow-up for {selectedLead?.name}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Follow-up Date</Label>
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
                <Label htmlFor="followUpNote">Note (optional)</Label>
                <Textarea
                  id="followUpNote"
                  value={followUpNote}
                  onChange={(e) => setFollowUpNote(e.target.value)}
                  placeholder="Add a note about this follow-up..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowFollowUpDialog(false)}>Cancel</Button>
              <Button onClick={handleSetFollowUp} disabled={!followUpDate}>Set Follow-up</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

// Lead List Item Component
interface LeadListItemProps {
  lead: MerchantLead;
  admins: { id: string; email: string }[];
  onMarkContacted: () => void;
  onSetFollowUp: () => void;
  onOpen: () => void;
}

function LeadListItem({ lead, admins, onMarkContacted, onSetFollowUp, onOpen }: LeadListItemProps) {
  const isOverdue = lead.next_follow_up_at && isPast(new Date(lead.next_follow_up_at));
  const assignedAdmin = admins.find((a) => a.id === lead.assigned_admin_id);

  return (
    <div className="border rounded-lg p-4 hover:bg-muted/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        {/* Lead Info */}
        <div className="flex-1 min-w-0 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-semibold text-base truncate">{lead.name}</h3>
            <Badge variant={lead.stage === "rejected" ? "destructive" : "secondary"} className="text-xs">
              {lead.stage.replace("_", " ")}
            </Badge>
            {lead.lead_score > 0 && (
              <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                Score: {lead.lead_score}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
            {lead.postcode_area && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {lead.postcode_area}
              </span>
            )}
            {lead.category && (
              <span className="capitalize">{lead.category}</span>
            )}
            {assignedAdmin && (
              <span className="flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                {assignedAdmin.email.split("@")[0]}
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
            {lead.last_contacted_at && (
              <span className="flex items-center gap-1">
                <Phone className="h-3 w-3" />
                Last contact: {formatDistanceToNow(new Date(lead.last_contacted_at), { addSuffix: true })}
              </span>
            )}
            {lead.next_follow_up_at && (
              <span className={cn(
                "flex items-center gap-1",
                isOverdue && "text-destructive font-medium"
              )}>
                {isOverdue && <AlertCircle className="h-3 w-3" />}
                <Clock className="h-3 w-3" />
                Follow-up: {format(new Date(lead.next_follow_up_at), "MMM d")}
                {isOverdue && " (overdue)"}
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onMarkContacted}>
            <Phone className="h-4 w-4 mr-1" />
            Contacted
          </Button>
          <Button variant="outline" size="sm" onClick={onSetFollowUp}>
            <CalendarIcon className="h-4 w-4 mr-1" />
            Follow-up
          </Button>
          <Button size="sm" onClick={onOpen}>
            <ExternalLink className="h-4 w-4 mr-1" />
            Open
          </Button>
        </div>
      </div>
    </div>
  );
}
