import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown, Pause, Play, Copy, Edit, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

type DealState = 'draft' | 'scheduled' | 'active' | 'paused' | 'expired';

interface DealStateManagerProps {
  dealId: string;
  currentState: DealState;
  onStateChange: () => void;
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function DealStateManager({
  dealId,
  currentState,
  onStateChange,
  onEdit,
  onDuplicate,
  onDelete,
}: DealStateManagerProps) {
  const getStateBadge = (state: DealState) => {
    const variants: Record<DealState, { variant: any; label: string }> = {
      draft: { variant: "secondary", label: "Draft" },
      scheduled: { variant: "outline", label: "Scheduled" },
      active: { variant: "default", label: "Active" },
      paused: { variant: "secondary", label: "Paused" },
      expired: { variant: "destructive", label: "Expired" },
    };
    const config = variants[state];
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleStateChange = async (newState: DealState) => {
    try {
      const { error } = await supabase
        .from("deal")
        .update({ state: newState })
        .eq("id", dealId);

      if (error) throw error;

      toast({
        title: "Deal state updated",
        description: `Deal is now ${newState}`,
      });
      onStateChange();
    } catch (error) {
      console.error("Error updating deal state:", error);
      toast({
        title: "Error",
        description: "Failed to update deal state",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex items-center gap-2">
      {getStateBadge(currentState)}
      
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm">
            Actions <ChevronDown className="ml-2 h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={onEdit}>
            <Edit className="mr-2 h-4 w-4" />
            Edit
          </DropdownMenuItem>
          
          {currentState === 'active' && (
            <DropdownMenuItem onClick={() => handleStateChange('paused')}>
              <Pause className="mr-2 h-4 w-4" />
              Pause
            </DropdownMenuItem>
          )}
          
          {currentState === 'paused' && (
            <DropdownMenuItem onClick={() => handleStateChange('active')}>
              <Play className="mr-2 h-4 w-4" />
              Resume
            </DropdownMenuItem>
          )}
          
          {currentState === 'draft' && (
            <DropdownMenuItem onClick={() => handleStateChange('active')}>
              <Play className="mr-2 h-4 w-4" />
              Publish
            </DropdownMenuItem>
          )}
          
          <DropdownMenuItem onClick={onDuplicate}>
            <Copy className="mr-2 h-4 w-4" />
            Duplicate
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={onDelete} className="text-destructive">
            <Trash2 className="mr-2 h-4 w-4" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}