import { useState, useEffect } from "react";
import { useOutletContext, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCategoryConfig } from "@/hooks/useCategoryConfig";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { UtensilsCrossed, Edit, Trash2, Plus, ChevronUp, ChevronDown, GripVertical, Eye, Loader2, Ban } from "lucide-react";
import { cn } from "@/lib/utils";
import { StudentPreviewModal } from "@/components/business/StudentPreviewModal";

interface Business {
  id: string;
  name: string;
  logo_url: string | null;
  banner_url: string | null;
  category: string;
  address: string | null;
  city: string | null;
}

interface MenuItem {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  is_available: boolean;
  section_name: string;
  tags: string[] | null;
  position: number | null;
  created_at: string;
  updated_at: string;
}

export default function BusinessMenu() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Gate: only show menu management for categories that support menus
  const { supportsMenu, loading: categoryLoading } = useCategoryConfig(business?.category ?? null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    section_name: "",
    tags: "",
    is_available: true,
  });
  const [renamingSectionFrom, setRenamingSectionFrom] = useState<string | null>(null);
  const [renamingSectionTo, setRenamingSectionTo] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activeDeal, setActiveDeal] = useState<string | null>(null);

  // Load active deal for preview
  const loadActiveDeal = async () => {
    try {
      const { data } = await supabase
        .from("deal")
        .select("id")
        .eq("business_id", business.id)
        .eq("status", "active")
        .limit(1)
        .maybeSingle();
      
      if (data) {
        setActiveDeal(data.id);
      }
    } catch (err) {
      console.error("Error loading active deal:", err);
    }
  };

  useEffect(() => {
    if (business) {
      loadMenuItems();
      loadActiveDeal();
    }
  }, [business]);

  const loadMenuItems = async () => {
    try {
      const { data, error } = await supabase
        .from("menu_item")
        .select("*")
        .eq("business_id", business.id)
        .order("section_name", { ascending: true })
        .order("position", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (error) throw error;
      setMenuItems(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading menu",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const sections = Array.from(new Set(menuItems.map(item => item.section_name))).sort();

  const handleOpenDialog = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        description: item.description || "",
        price: item.price.toString(),
        section_name: item.section_name,
        tags: item.tags ? item.tags.join(", ") : "",
        is_available: item.is_available,
      });
    } else {
      setEditingItem(null);
      setFormData({
        name: "",
        description: "",
        price: "",
        section_name: "",
        tags: "",
        is_available: true,
      });
    }
    setDialogOpen(true);
  };

  const handleSaveItem = async () => {
    try {
      const price = parseFloat(formData.price);
      if (isNaN(price) || price < 0) {
        toast({
          variant: "destructive",
          title: "Invalid price",
          description: "Please enter a valid price",
        });
        return;
      }

      if (!formData.name.trim()) {
        toast({
          variant: "destructive",
          title: "Name required",
          description: "Please enter an item name",
        });
        return;
      }

      if (!formData.section_name.trim()) {
        toast({
          variant: "destructive",
          title: "Section required",
          description: "Please enter a section name (e.g., 'Burgers', 'Pizza', 'Drinks')",
        });
        return;
      }

      const tagsArray = formData.tags
        .split(",")
        .map(t => t.trim())
        .filter(t => t.length > 0);

      const itemData = {
        business_id: business.id,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price,
        section_name: formData.section_name.trim(),
        tags: tagsArray.length > 0 ? tagsArray : null,
        is_available: formData.is_available,
      };

      if (editingItem) {
        const { error } = await supabase
          .from("menu_item")
          .update(itemData)
          .eq("id", editingItem.id);

        if (error) throw error;

        toast({
          title: "Item updated",
          description: "Menu item has been updated successfully",
        });
      } else {
        const { error } = await supabase
          .from("menu_item")
          .insert(itemData);

        if (error) throw error;

        toast({
          title: "Item added",
          description: "Menu item has been added successfully",
        });
      }

      setDialogOpen(false);
      loadMenuItems();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error saving item",
        description: error.message,
      });
    }
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      const { error } = await supabase
        .from("menu_item")
        .update({ is_available: !item.is_available })
        .eq("id", item.id);

      if (error) throw error;

      toast({
        title: "Availability updated",
        description: `${item.name} is now ${!item.is_available ? "available" : "unavailable"}`,
      });

      loadMenuItems();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating availability",
        description: error.message,
      });
    }
  };

  const handleDeleteItem = async (item: MenuItem) => {
    if (!confirm(`Are you sure you want to delete "${item.name}"?`)) return;

    try {
      const { error } = await supabase
        .from("menu_item")
        .delete()
        .eq("id", item.id);

      if (error) throw error;

      toast({
        title: "Item deleted",
        description: "Menu item has been deleted",
      });

      loadMenuItems();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error deleting item",
        description: error.message,
      });
    }
  };

  const handleMoveItem = async (item: MenuItem, direction: "up" | "down") => {
    const sectionItems = menuItems.filter(i => i.section_name === item.section_name);
    const currentIndex = sectionItems.findIndex(i => i.id === item.id);
    
    if (
      (direction === "up" && currentIndex === 0) ||
      (direction === "down" && currentIndex === sectionItems.length - 1)
    ) {
      return;
    }

    const swapIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    const swapItem = sectionItems[swapIndex];

    try {
      const updates = [
        {
          id: item.id,
          position: swapItem.position ?? swapIndex,
        },
        {
          id: swapItem.id,
          position: item.position ?? currentIndex,
        },
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from("menu_item")
          .update({ position: update.position })
          .eq("id", update.id);
        if (error) throw error;
      }

      loadMenuItems();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error reordering",
        description: error.message,
      });
    }
  };

  const handleRenameSection = async () => {
    if (!renamingSectionFrom || !renamingSectionTo.trim()) return;

    try {
      const { error } = await supabase
        .from("menu_item")
        .update({ section_name: renamingSectionTo.trim() })
        .eq("business_id", business.id)
        .eq("section_name", renamingSectionFrom);

      if (error) throw error;

      toast({
        title: "Section renamed",
        description: `"${renamingSectionFrom}" renamed to "${renamingSectionTo.trim()}"`,
      });

      setRenamingSectionFrom(null);
      setRenamingSectionTo("");
      loadMenuItems();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error renaming section",
        description: error.message,
      });
    }
  };

  // Loading state for category config
  if (categoryLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Gate: category doesn't support menus
  if (!supportsMenu) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Menu</h1>
          <p className="text-muted-foreground mt-1">Menu management for your business</p>
        </div>
        <Card>
          <CardContent className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Ban className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">Menus not available for your category</p>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Menu management is available for food & beverage businesses. 
              Your business category doesn't require a menu.
            </p>
            <Button variant="outline" onClick={() => navigate("/business/dashboard")}>
              Back to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start gap-4">
        <div>
          <h1 className="text-3xl font-bold">Menu</h1>
          <p className="text-muted-foreground mt-1">Add sections like Burgers, Pizza, Drinks and list items under each</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setPreviewOpen(true)}>
            <Eye className="h-4 w-4 mr-2" />
            Preview Student View
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Item
          </Button>
        </div>
      </div>

      {loading ? (
        <Card>
          <CardContent className="text-center py-8">
            <div className="text-muted-foreground">Loading menu...</div>
          </CardContent>
        </Card>
      ) : menuItems.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12 space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-medium">No menu items yet</p>
            <p className="text-sm text-muted-foreground">Click "Add Item" to create your first menu section and item</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {sections.map(section => {
            const sectionItems = menuItems.filter(item => item.section_name === section);
            return (
              <Card key={section}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <UtensilsCrossed className="h-5 w-5" />
                      {section}
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRenamingSectionFrom(section);
                        setRenamingSectionTo(section);
                      }}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Rename
                    </Button>
                  </div>
                  <CardDescription>
                    {sectionItems.length} item{sectionItems.length !== 1 ? "s" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {sectionItems.map((item, index) => (
                      <div
                        key={item.id}
                        className={cn(
                          "flex items-start gap-3 p-3 rounded-lg border bg-card",
                          !item.is_available && "opacity-60"
                        )}
                      >
                        <div className="flex flex-col gap-1 pt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleMoveItem(item, "up")}
                            disabled={index === 0}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </Button>
                          <GripVertical className="h-4 w-4 text-muted-foreground" />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => handleMoveItem(item, "down")}
                            disabled={index === sectionItems.length - 1}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </Button>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <div className="font-medium">{item.name}</div>
                              {item.description && (
                                <div className="text-sm text-muted-foreground mt-1">{item.description}</div>
                              )}
                              {item.tags && item.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                  {item.tags.map((tag, i) => (
                                    <Badge key={i} variant="secondary" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="text-right font-medium whitespace-nowrap">
                              £{item.price.toFixed(2)}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 mt-3">
                            <Switch
                              checked={item.is_available}
                              onCheckedChange={() => handleToggleAvailability(item)}
                            />
                            <span className="text-sm text-muted-foreground">
                              {item.is_available ? "Available" : "Unavailable"}
                            </span>
                            <div className="flex-1" />
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleOpenDialog(item)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleDeleteItem(item)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add/Edit Item Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the menu item details" : "Add a new item to your menu"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Item Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Classic Burger"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Beef patty, cheese, lettuce, tomato..."
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="price">Price (£) *</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  placeholder="0.00"
                />
              </div>
              <div>
                <Label htmlFor="section_name">Section *</Label>
                <Input
                  id="section_name"
                  value={formData.section_name}
                  onChange={(e) => setFormData({ ...formData, section_name: e.target.value })}
                  placeholder="e.g. Burgers, Pizza"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="tags">Tags (optional)</Label>
              <Input
                id="tags"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="vegan, halal, spicy (comma separated)"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Separate tags with commas. Examples: vegan, halal, spicy, gluten-free
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="available"
                checked={formData.is_available}
                onCheckedChange={(checked) => setFormData({ ...formData, is_available: checked })}
              />
              <Label htmlFor="available">Available for orders</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveItem}>
              {editingItem ? "Update" : "Add"} Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rename Section Dialog */}
      <Dialog open={!!renamingSectionFrom} onOpenChange={(open) => {
        if (!open) {
          setRenamingSectionFrom(null);
          setRenamingSectionTo("");
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Section</DialogTitle>
            <DialogDescription>
              Rename "{renamingSectionFrom}" to a new section name
            </DialogDescription>
          </DialogHeader>
          <div>
            <Label htmlFor="new-section-name">New Section Name</Label>
            <Input
              id="new-section-name"
              value={renamingSectionTo}
              onChange={(e) => setRenamingSectionTo(e.target.value)}
              placeholder="Enter new section name"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setRenamingSectionFrom(null);
              setRenamingSectionTo("");
            }}>
              Cancel
            </Button>
            <Button onClick={handleRenameSection}>
              Rename Section
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Student Preview Modal */}
      <StudentPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        business={business}
        dealId={activeDeal || undefined}
      />
    </div>
  );
}