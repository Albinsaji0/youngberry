import { Button } from "@/components/ui/button";
import { 
  Users, 
  Search, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  FolderOpen,
  Plus,
  Filter,
} from "lucide-react";
import { LeadStage } from "@/types/crm";

interface OutreachEmptyStateProps {
  stage?: LeadStage;
  hasFilters?: boolean;
  onClearFilters?: () => void;
  onAddLead?: () => void;
}

const stageEmptyStates: Record<LeadStage, { icon: React.ReactNode; title: string; description: string }> = {
  to_contact: {
    icon: <Users className="h-12 w-12 text-muted-foreground/50" />,
    title: "No leads to contact",
    description: "Add new leads to start building your pipeline.",
  },
  approached: {
    icon: <Clock className="h-12 w-12 text-muted-foreground/50" />,
    title: "No approached leads",
    description: "Leads you've contacted will appear here while you follow up.",
  },
  accepted: {
    icon: <CheckCircle2 className="h-12 w-12 text-muted-foreground/50" />,
    title: "No accepted leads",
    description: "Leads that accept your offer will appear here for onboarding.",
  },
  onboarded: {
    icon: <CheckCircle2 className="h-12 w-12 text-green-500/50" />,
    title: "No onboarded merchants yet",
    description: "Successfully onboarded merchants will appear here.",
  },
  rejected: {
    icon: <XCircle className="h-12 w-12 text-muted-foreground/50" />,
    title: "No rejected leads",
    description: "Leads that decline will be tracked here for future reference.",
  },
};

export function OutreachEmptyState({ 
  stage, 
  hasFilters = false, 
  onClearFilters, 
  onAddLead 
}: OutreachEmptyStateProps) {
  // Filtered empty state
  if (hasFilters) {
    return (
      <div className="text-center py-12 space-y-4">
        <Filter className="h-12 w-12 mx-auto text-muted-foreground/50" />
        <div>
          <h3 className="font-medium text-lg">No matching leads</h3>
          <p className="text-muted-foreground text-sm mt-1">
            Try adjusting your filters to see more results.
          </p>
        </div>
        {onClearFilters && (
          <Button variant="outline" onClick={onClearFilters}>
            Clear Filters
          </Button>
        )}
      </div>
    );
  }

  // Stage-specific empty state
  if (stage && stageEmptyStates[stage]) {
    const { icon, title, description } = stageEmptyStates[stage];
    return (
      <div className="text-center py-12 space-y-4">
        {icon}
        <div>
          <h3 className="font-medium text-lg">{title}</h3>
          <p className="text-muted-foreground text-sm mt-1">{description}</p>
        </div>
        {stage === "to_contact" && onAddLead && (
          <Button onClick={onAddLead}>
            <Plus className="h-4 w-4 mr-2" />
            Add Lead
          </Button>
        )}
      </div>
    );
  }

  // Default empty state
  return (
    <div className="text-center py-12 space-y-4">
      <FolderOpen className="h-12 w-12 mx-auto text-muted-foreground/50" />
      <div>
        <h3 className="font-medium text-lg">No leads found</h3>
        <p className="text-muted-foreground text-sm mt-1">
          Get started by adding your first lead.
        </p>
      </div>
      {onAddLead && (
        <Button onClick={onAddLead}>
          <Plus className="h-4 w-4 mr-2" />
          Add Lead
        </Button>
      )}
    </div>
  );
}

export function OutreachNotFound() {
  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="text-center space-y-4">
        <Search className="h-12 w-12 mx-auto text-muted-foreground/50" />
        <div>
          <h3 className="font-medium text-lg">Lead not found</h3>
          <p className="text-muted-foreground text-sm mt-1">
            This lead may have been deleted or you don't have permission to view it.
          </p>
        </div>
        <Button variant="outline" asChild>
          <a href="/admin/outreach">Back to Outreach</a>
        </Button>
      </div>
    </div>
  );
}
