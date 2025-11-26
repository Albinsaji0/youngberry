import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ShoppingCart, Plus, Minus, ArrowLeft } from "lucide-react";

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string | null;
}

interface CartItem extends MenuItem {
  quantity: number;
}

interface Business {
  id: string;
  name: string;
  address: string | null;
}

interface Deal {
  id: string;
  title: string;
  description: string | null;
}

export default function StudentOrderMenu() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const businessId = searchParams.get("businessId");
  const dealId = searchParams.get("dealId");
  
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [deal, setDeal] = useState<Deal | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    if (businessId) {
      loadData();
    }
  }, [businessId]);

  const loadData = async () => {
    try {
      // Load business
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, name, address")
        .eq("id", businessId)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);

      // Load deal if provided
      if (dealId) {
        const { data: dealData, error: dealError } = await supabase
          .from("deal")
          .select("id, title, description")
          .eq("id", dealId)
          .eq("status", "active")
          .maybeSingle();

        if (dealError) throw dealError;
        
        if (!dealData) {
          toast({
            title: "Deal not available",
            description: "This deal is no longer active.",
            variant: "destructive",
          });
          navigate("/student/home");
          return;
        }
        
        setDeal(dealData);
      }

      // Load menu items
      const { data: menuData, error: menuError } = await supabase
        .from("menu_item")
        .select("id, name, description, price, category")
        .eq("business_id", businessId)
        .eq("is_available", true)
        .order("category")
        .order("name");

      if (menuError) throw menuError;
      setMenuItems(menuData || []);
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

  const addToCart = (item: MenuItem) => {
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    const existing = cart.find((c) => c.id === itemId);
    if (existing && existing.quantity > 1) {
      setCart(cart.map((c) => (c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c)));
    } else {
      setCart(cart.filter((c) => c.id !== itemId));
    }
  };

  const getCartQuantity = (itemId: string) => {
    return cart.find((c) => c.id === itemId)?.quantity || 0;
  };

  const calculateSubtotal = () => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  };

  const calculateDiscount = (subtotal: number) => {
    // For MVP, assume 10% student discount if ordering from a deal
    // In future, this can be pulled from the deal's discount percentage field
    if (dealId) {
      return subtotal * 0.10;
    }
    return 0;
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      toast({
        variant: "destructive",
        title: "Cart is empty",
        description: "Please add items to your cart before placing an order",
      });
      return;
    }

    setPlacing(true);
    try {
      // Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        toast({
          variant: "destructive",
          title: "Not signed in",
          description: "Please log in to place an order",
        });
        return;
      }

      const subtotal = calculateSubtotal();
      const discountAmount = calculateDiscount(subtotal);
      const total = subtotal - discountAmount;

      // Create order
      const { data: orderData, error: orderError } = await supabase
        .from("food_order")
        .insert({
          business_id: businessId,
          student_user_id: user.id,
          status: "pending",
          subtotal,
          discount_amount: discountAmount,
          total,
          deal_id: dealId || null,
          notes: notes.trim() || null,
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = cart.map((item) => ({
        order_id: orderData.id,
        menu_item_id: item.id,
        name: item.name,
        unit_price: item.price,
        quantity: item.quantity,
        line_total: item.price * item.quantity,
      }));

      const { error: itemsError } = await supabase
        .from("order_item")
        .insert(orderItems);

      if (itemsError) throw itemsError;

      toast({
        title: "Order placed!",
        description: "Your order is pending confirmation from the business",
      });

      // Navigate to order confirmation
      navigate(`/student/orders/${orderData.id}`);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error placing order",
        description: error.message,
      });
    } finally {
      setPlacing(false);
    }
  };

  const subtotal = calculateSubtotal();
  const discountAmount = calculateDiscount(subtotal);
  const total = subtotal - discountAmount;

  // Group menu items by category
  const categorizedItems = menuItems.reduce((acc, item) => {
    const category = item.category || "Uncategorized";
    if (!acc[category]) acc[category] = [];
    acc[category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {business && (
          <div>
            <h1 className="text-3xl font-bold">{business.name}</h1>
            {business.address && (
              <p className="text-muted-foreground">{business.address}</p>
            )}
            {deal && (
              <Badge className="mt-2">{deal.title}</Badge>
            )}
          </div>
        )}

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading menu...</div>
        ) : menuItems.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-lg font-medium">No items available</p>
              <p className="text-sm text-muted-foreground">This menu is currently unavailable</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {Object.entries(categorizedItems).map(([category, items]) => (
              <div key={category} className="space-y-3">
                <h2 className="text-xl font-semibold">{category}</h2>
                {items.map((item) => {
                  const quantity = getCartQuantity(item.id);
                  return (
                    <Card key={item.id}>
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <CardTitle className="text-lg">{item.name}</CardTitle>
                            {item.description && (
                              <CardDescription>{item.description}</CardDescription>
                            )}
                          </div>
                          <div className="text-lg font-semibold">£{item.price.toFixed(2)}</div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {quantity === 0 ? (
                          <Button onClick={() => addToCart(item)} className="w-full">
                            <Plus className="h-4 w-4 mr-2" />
                            Add to Cart
                          </Button>
                        ) : (
                          <div className="flex items-center justify-between">
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => removeFromCart(item.id)}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="text-lg font-semibold">{quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              onClick={() => addToCart(item)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ))}

            <Card>
              <CardHeader>
                <CardTitle>Add a note (optional)</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. No onions, extra sauce..."
                  rows={3}
                  maxLength={500}
                />
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {/* Cart Summary - Fixed Bottom */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t shadow-lg">
          <div className="max-w-2xl mx-auto px-4 py-4 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>£{subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between items-center text-sm text-green-600">
                <span>Student discount:</span>
                <span>-£{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center font-semibold text-lg">
              <span>Total to pay in-store:</span>
              <span>£{total.toFixed(2)}</span>
            </div>
            <Button
              onClick={handlePlaceOrder}
              disabled={placing}
              className="w-full"
              size="lg"
            >
              <ShoppingCart className="h-5 w-5 mr-2" />
              {placing ? "Placing order..." : `Place Order (${cart.length} items)`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
