import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";
import { useMerchantLead } from "@/hooks/useMerchantLead";
import {
  toggleOnboardingTask,
  addOnboardingTask,
  changeLeadStage,
} from "@/lib/outreach";
import { getErrorToast } from "@/lib/supabaseErrors";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { OutreachOnboardingSkeleton } from "@/components/admin/OutreachLoadingState";
import { OutreachNotFound } from "@/components/admin/OutreachEmptyState";
import { OutreachErrorState } from "@/components/admin/OutreachErrorState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Plus,
  Pencil,
  PartyPopper,
  Clock,
  User,
} from "lucide-react";

export default function AdminOutreachOnboarding() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { lead, tasks, loading, error, refetch } = useMerchantLead(id);

  // Dialog states
  const [showAddTask, setShowAddTask] = useState(false);
  const [showEditNote, setShowEditNote] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Form states
  const [newTaskLabel, setNewTaskLabel] = useState("");
  const [taskNote, setTaskNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/admin/outreach/${id}`}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Lead Details
            </Link>
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Onboarding Checklist</h1>
          </div>
          <OutreachOnboardingSkeleton />
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
          <Button variant="ghost" size="sm" asChild>
            <Link to={`/admin/outreach/${id}`}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Lead Details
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
        <div className="max-w-3xl mx-auto px-4 py-6">
          <OutreachNotFound />
        </div>
      </div>
    );
  }

  // Calculate progress
  const completedCount = tasks.filter((t) => t.is_completed).length;
  const totalCount = tasks.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
  const allComplete = totalCount > 0 && completedCount === totalCount;

  // Handlers
  const handleToggleTask = async (taskId: string, isCompleted: boolean, currentNote?: string | null) => {
    try {
      await toggleOnboardingTask(taskId, isCompleted, currentNote);
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  const handleAddTask = async () => {
    if (!newTaskLabel.trim()) {
      toast({ title: "Label is required", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const taskKey = `custom_${Date.now()}`;
      await addOnboardingTask(lead.id, taskKey, newTaskLabel.trim());
      toast({ title: "Task added" });
      setShowAddTask(false);
      setNewTaskLabel("");
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEditNote = (taskId: string, currentNote: string | null) => {
    setEditingTaskId(taskId);
    setTaskNote(currentNote || "");
    setShowEditNote(true);
  };

  const handleSaveNote = async () => {
    if (!editingTaskId) return;

    const task = tasks.find((t) => t.id === editingTaskId);
    if (!task) return;

    setSaving(true);
    try {
      await toggleOnboardingTask(editingTaskId, task.is_completed, taskNote || null);
      toast({ title: "Note saved" });
      setShowEditNote(false);
      setEditingTaskId(null);
      setTaskNote("");
      refetch();
    } catch (err) {
      toast(getErrorToast(err));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkOnboarded = async () => {
    try {
      await changeLeadStage(lead.id, "onboarded", "All onboarding tasks completed");
      toast({ title: "Lead marked as onboarded!", description: "All tasks completed successfully" });
      navigate(`/admin/outreach/${lead.id}`);
    } catch (err) {
      toast(getErrorToast(err));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Back button */}
        <Button variant="ghost" size="sm" asChild>
          <Link to={`/admin/outreach/${lead.id}`}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Lead Details
          </Link>
        </Button>

        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Onboarding Checklist</h1>
          <p className="text-muted-foreground">{lead.name}</p>
        </div>

        {/* Progress Summary */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg">Progress</CardTitle>
                <CardDescription>
                  {completedCount} of {totalCount} tasks completed
                </CardDescription>
              </div>
              <div className="text-2xl font-bold text-primary">
                {Math.round(progress)}%
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Progress value={progress} className="h-3" />
          </CardContent>
        </Card>

        {/* All Complete Alert */}
        {allComplete && lead.stage !== "onboarded" && (
          <Alert className="border-green-200 bg-green-50">
            <PartyPopper className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-800">All tasks complete!</AlertTitle>
            <AlertDescription className="text-green-700">
              <div className="flex items-center justify-between mt-2">
                <span>Ready to mark this lead as onboarded?</span>
                <Button 
                  size="sm" 
                  onClick={handleMarkOnboarded}
                  className="bg-green-600 hover:bg-green-700"
                >
                  Mark Onboarded
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        )}

        {/* Already Onboarded Badge */}
        {lead.stage === "onboarded" && (
          <Alert className="border-primary/20 bg-primary/5">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <AlertTitle>Lead is Onboarded</AlertTitle>
            <AlertDescription>
              This lead has been successfully onboarded.
            </AlertDescription>
          </Alert>
        )}

        {/* Tasks List */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-base">Tasks</CardTitle>
            <Button size="sm" variant="outline" onClick={() => setShowAddTask(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Task
            </Button>
          </CardHeader>
          <CardContent>
            {tasks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Circle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No tasks yet.</p>
                <p className="text-sm">Add a task to get started.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {tasks.map((task) => (
                  <div
                    key={task.id}
                    className={cn(
                      "p-4 rounded-lg border transition-colors",
                      task.is_completed 
                        ? "bg-green-50/50 border-green-200" 
                        : "bg-background hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={task.is_completed}
                        onCheckedChange={(checked) => 
                          handleToggleTask(task.id, !!checked, task.note)
                        }
                        className="mt-0.5"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className={cn(
                            "font-medium",
                            task.is_completed && "line-through text-muted-foreground"
                          )}>
                            {task.label}
                          </p>
                          {task.task_key.startsWith("custom_") && (
                            <Badge variant="outline" className="text-xs">Custom</Badge>
                          )}
                        </div>

                        {/* Note */}
                        {task.note && (
                          <p className="text-sm text-muted-foreground mt-1 italic">
                            "{task.note}"
                          </p>
                        )}

                        {/* Completion info */}
                        {task.is_completed && task.completed_at && (
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(task.completed_at), "MMM d, yyyy 'at' h:mm a")}
                            </span>
                            {task.completed_by && (
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                Completed by admin
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Edit note button */}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 shrink-0"
                        onClick={() => handleEditNote(task.id, task.note)}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="flex gap-3 justify-end">
          <Button variant="outline" asChild>
            <Link to={`/admin/outreach/${lead.id}`}>
              Back to Lead
            </Link>
          </Button>
          {allComplete && lead.stage !== "onboarded" && (
            <Button onClick={handleMarkOnboarded}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Mark Onboarded
            </Button>
          )}
        </div>

        {/* Add Task Dialog */}
        <Dialog open={showAddTask} onOpenChange={setShowAddTask}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Custom Task</DialogTitle>
              <DialogDescription>
                Add a custom onboarding task for this lead.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Task Label *</Label>
                <Input
                  value={newTaskLabel}
                  onChange={(e) => setNewTaskLabel(e.target.value)}
                  placeholder="e.g. Set up payment method"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleAddTask();
                    }
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAddTask(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddTask} disabled={saving || !newTaskLabel.trim()}>
                {saving ? "Adding..." : "Add Task"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Note Dialog */}
        <Dialog open={showEditNote} onOpenChange={setShowEditNote}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Task Note</DialogTitle>
              <DialogDescription>
                Add or update a note for this task.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Note</Label>
                <Textarea
                  value={taskNote}
                  onChange={(e) => setTaskNote(e.target.value)}
                  placeholder="Add a note about this task..."
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setShowEditNote(false);
                setEditingTaskId(null);
                setTaskNote("");
              }}>
                Cancel
              </Button>
              <Button onClick={handleSaveNote} disabled={saving}>
                {saving ? "Saving..." : "Save Note"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
