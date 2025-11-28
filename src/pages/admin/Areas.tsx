import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, MapPin } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Area = {
  id: string;
  postcode_area: string;
  friendly_name: string | null;
  is_active: boolean;
  created_at: string;
};

export default function AdminAreas() {
  const [areas, setAreas] = useState<Area[]>([]);
  const [newPostcodeArea, setNewPostcodeArea] = useState("");
  const [newFriendlyName, setNewFriendlyName] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadAreas();
  }, []);

  const loadAreas = async () => {
    const { data, error } = await supabase
      .from("areas")
      .select("*")
      .order("postcode_area");

    if (error) {
      toast({ title: "Error loading areas", variant: "destructive" });
      return;
    }

    setAreas(data || []);
  };

  const handleAddArea = async () => {
    if (!newPostcodeArea) {
      toast({ title: "Please enter a postcode area", variant: "destructive" });
      return;
    }

    const { error } = await supabase.from("areas").insert({
      postcode_area: newPostcodeArea.toUpperCase(),
      friendly_name: newFriendlyName || null,
      is_active: true
    });

    if (error) {
      toast({ title: "Error adding area", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "create_area",
      entity_type: "area",
      metadata: { postcode_area: newPostcodeArea, friendly_name: newFriendlyName }
    });

    toast({ title: "Area added successfully" });
    setNewPostcodeArea("");
    setNewFriendlyName("");
    loadAreas();
  };

  const handleToggleActive = async (area: Area) => {
    const { error } = await supabase
      .from("areas")
      .update({ is_active: !area.is_active })
      .eq("id", area.id);

    if (error) {
      toast({ title: "Error updating area", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: area.is_active ? "deactivate_area" : "activate_area",
      entity_type: "area",
      entity_id: area.id,
      metadata: { postcode_area: area.postcode_area }
    });

    toast({ 
      title: area.is_active ? "Area deactivated" : "Area activated" 
    });
    loadAreas();
  };

  const handleDelete = async (area: Area) => {
    const { error } = await supabase
      .from("areas")
      .delete()
      .eq("id", area.id);

    if (error) {
      toast({ title: "Error deleting area", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "delete_area",
      entity_type: "area",
      entity_id: area.id,
      metadata: { postcode_area: area.postcode_area }
    });

    toast({ title: "Area deleted" });
    loadAreas();
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <AdminPageHeader title="Areas Management" subtitle="Manage postcode areas and locations" />

        <Card>
          <CardHeader>
            <CardTitle>Add New Area</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="postcode">Postcode Area</Label>
                <Input
                  id="postcode"
                  placeholder="e.g., SW1, M1"
                  value={newPostcodeArea}
                  onChange={(e) => setNewPostcodeArea(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="friendly">Friendly Name (optional)</Label>
                <Input
                  id="friendly"
                  placeholder="e.g., Westminster, Manchester City Centre"
                  value={newFriendlyName}
                  onChange={(e) => setNewFriendlyName(e.target.value)}
                />
              </div>
              <div className="flex items-end">
                <Button onClick={handleAddArea} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Area
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Areas ({areas.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {areas.map((area) => (
                <div
                  key={area.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{area.postcode_area}</span>
                        {!area.is_active && (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                      {area.friendly_name && (
                        <p className="text-sm text-muted-foreground">{area.friendly_name}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`active-${area.id}`} className="text-sm">Active</Label>
                      <Switch
                        id={`active-${area.id}`}
                        checked={area.is_active}
                        onCheckedChange={() => handleToggleActive(area)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(area)}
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
