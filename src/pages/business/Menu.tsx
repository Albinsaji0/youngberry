import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { UtensilsCrossed, Edit, Trash2, Plus } from "lucide-react";

interface Business {
  id: string;
  name: string;
}

interface MenuItem {
  id: string;
  business_id: string;
  name: string;
  description: string | null;
  price: number;
  is_available: boolean;
  section_name: string;
  created_at: string;
  updated_at: string;
}

export default function BusinessMenu() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    section_name: "",
    is_available: true,
  });

  useEffect(() => {
    if (business) {
      loadMenuItems();
    }
  }, [business]);

  const loadMenuItems = async () => {
    try {
      const { data, error } = await supabase
        .from("menu_item")
        .select("*")
        .eq("business_id", business.id)
        .order("section_name", { ascending: true })
        .order("name", { ascending: true });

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

  const handleOpenDialog = (item?: MenuItem) => {
    if (item) {
      setEditingItem(item);
      setFormData({
        name: item.name,
        description: item.description || "",
        price: item.price.toString(),
        section_name: item.section_name,
        is_available: item.is_available,
      });
    } else {
      setEditingItem(null);
      setFormData({
        name: "",
        description: "",
        price: "",
        section_name: "",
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
          description: "Please enter a section name (e.g., 'Mains', 'Drinks')",
        });
        return;
      }

      const itemData = {
        business_id: business.id,
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        price,
        section_name: formData.section_name.trim(),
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

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Menu</h1>
          <p className="text-muted-foreground">Manage your click & collect menu items</p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5" />
            Menu Items
          </CardTitle>
          <CardDescription>
            Items available for student click & collect orders
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading menu...</div>
          ) : menuItems.length === 0 ? (
            <div className="text-center py-12 space-y-4">
              <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center">
                <UtensilsCrossed className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg font-medium">No menu items yet</p>
              <p className="text-sm text-muted-foreground">Add your first menu item to start accepting orders</p>
            </div>
          ) : (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Section</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {menuItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.name}</div>
                          {item.description && (
                            <div className="text-sm text-muted-foreground">{item.description}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{item.section_name}</TableCell>
                      <TableCell>£{item.price.toFixed(2)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={item.is_available}
                            onCheckedChange={() => handleToggleAvailability(item)}
                          />
                          <Badge variant={item.is_available ? "default" : "secondary"}>
                            {item.is_available ? "Available" : "Unavailable"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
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
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the menu item details" : "Add a new item to your menu"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Cheeseburger"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Describe your item"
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
                  placeholder="e.g. Burgers, Pizza, Drinks"
                />
              </div>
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
    </div>
  );
}
