import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Plus, GripVertical, Trash2, Eye, EyeOff } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

type Category = {
  id: string;
  name: string;
  display_name: string;
  display_order: number;
  is_active: boolean;
};

export default function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDisplay, setNewCategoryDisplay] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("display_order");

    if (error) {
      toast({ title: "Error loading categories", variant: "destructive" });
      return;
    }

    setCategories(data || []);
  };

  const handleAddCategory = async () => {
    if (!newCategoryName || !newCategoryDisplay) {
      toast({ title: "Please fill all fields", variant: "destructive" });
      return;
    }

    const maxOrder = Math.max(...categories.map(c => c.display_order), 0);

    const { error } = await supabase.from("categories").insert({
      name: newCategoryName,
      display_name: newCategoryDisplay,
      display_order: maxOrder + 1,
      is_active: true
    });

    if (error) {
      toast({ title: "Error adding category", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "create_category",
      entity_type: "category",
      metadata: { name: newCategoryName, display_name: newCategoryDisplay }
    });

    toast({ title: "Category added successfully" });
    setNewCategoryName("");
    setNewCategoryDisplay("");
    loadCategories();
  };

  const handleToggleActive = async (category: Category) => {
    const { error } = await supabase
      .from("categories")
      .update({ is_active: !category.is_active })
      .eq("id", category.id);

    if (error) {
      toast({ title: "Error updating category", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: category.is_active ? "deactivate_category" : "activate_category",
      entity_type: "category",
      entity_id: category.id,
      metadata: { name: category.name }
    });

    toast({ 
      title: category.is_active ? "Category deactivated" : "Category activated" 
    });
    loadCategories();
  };

  const handleDelete = async (category: Category) => {
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (error) {
      toast({ title: "Error deleting category", variant: "destructive" });
      return;
    }

    // Log audit
    await supabase.from("audit_log").insert({
      admin_user_id: (await supabase.auth.getUser()).data.user?.id,
      action_type: "delete_category",
      entity_type: "category",
      entity_id: category.id,
      metadata: { name: category.name }
    });

    toast({ title: "Category deleted" });
    loadCategories();
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <AdminPageHeader title="Category Management" subtitle="Manage deal categories" />

        <Card>
          <CardHeader>
            <CardTitle>Add New Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                placeholder="Category name (e.g., food)"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
              />
              <Input
                placeholder="Display name (e.g., Food & Drink)"
                value={newCategoryDisplay}
                onChange={(e) => setNewCategoryDisplay(e.target.value)}
              />
              <Button onClick={handleAddCategory} className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Add Category
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Categories ({categories.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {categories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <GripVertical className="h-5 w-5 text-muted-foreground cursor-move" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{category.display_name}</span>
                        {!category.is_active && (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">{category.name}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleActive(category)}
                    >
                      {category.is_active ? (
                        <><EyeOff className="h-4 w-4 mr-2" />Hide</>
                      ) : (
                        <><Eye className="h-4 w-4 mr-2" />Show</>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(category)}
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
