import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Setting = {
  setting_key: string;
  setting_value: any;
  description: string;
};

export default function AdminSettings() {
  const [settings, setSettings] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    const { data, error } = await supabase
      .from("global_settings")
      .select("*");

    if (error) {
      toast({ title: "Error loading settings", variant: "destructive" });
      return;
    }

    const settingsMap: Record<string, any> = {};
    data?.forEach((setting: Setting) => {
      settingsMap[setting.setting_key] = setting.setting_value;
    });
    setSettings(settingsMap);
  };

  const handleSave = async () => {
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id;

    const updates = Object.entries(settings).map(([key, value]) => ({
      setting_key: key,
      setting_value: value,
      updated_by: userId
    }));

    for (const update of updates) {
      const { error } = await supabase
        .from("global_settings")
        .update({
          setting_value: update.setting_value,
          updated_by: update.updated_by
        })
        .eq("setting_key", update.setting_key);

      if (error) {
        toast({ title: `Error updating ${update.setting_key}`, variant: "destructive" });
        setLoading(false);
        return;
      }
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: userId,
      action_type: "update_global_settings",
      entity_type: "settings",
      metadata: { settings }
    });

    toast({ title: "Settings saved successfully" });
    setLoading(false);
  };

  const updateSetting = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <AdminPageHeader title="Global Settings" subtitle="Configure platform-wide settings" />
          <Button onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Deal Defaults</CardTitle>
            <CardDescription>
              Default values applied when merchants create deals
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="max_redemptions">
                Default Max Redemptions Per Student
              </Label>
              <Input
                id="max_redemptions"
                type="number"
                value={settings.default_max_redemptions_per_student || "1"}
                onChange={(e) => updateSetting("default_max_redemptions_per_student", e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Applied when merchant leaves this field blank
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Distance Limits</CardTitle>
            <CardDescription>
              Configure how far students can see deals
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="min_distance">Minimum Distance (km)</Label>
                <Input
                  id="min_distance"
                  type="number"
                  step="0.1"
                  value={settings.min_distance_km || "0.5"}
                  onChange={(e) => updateSetting("min_distance_km", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max_distance">Maximum Distance (km)</Label>
                <Input
                  id="max_distance"
                  type="number"
                  value={settings.max_distance_km || "50"}
                  onChange={(e) => updateSetting("max_distance_km", e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="default_distance">Default Distance (km)</Label>
              <Input
                id="default_distance"
                type="number"
                value={settings.default_distance_limit_km || "10"}
                onChange={(e) => updateSetting("default_distance_limit_km", e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Initial search radius shown to students
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Business Approval</CardTitle>
            <CardDescription>
              Control how new businesses join the platform
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="require_approval">Require Manual Approval</Label>
                <p className="text-sm text-muted-foreground">
                  New businesses must be approved by an admin before going live
                </p>
              </div>
              <Switch
                id="require_approval"
                checked={settings.require_business_approval === "true"}
                onCheckedChange={(checked) => 
                  updateSetting("require_business_approval", checked ? "true" : "false")
                }
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
