import { useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { ShoppingBag, Check, X, Clock, CheckCircle } from "lucide-react";

interface Business {
  id: string;
  name: string;
}

interface FoodOrder {
  id: string;
  business_id: string;
  student_user_id: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  total: number;
  notes: string | null;
  ready_in_minutes: number | null;
  created_at: string;
  order_item: OrderItem[];
}

interface OrderItem {
  id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export default function BusinessOrders() {
  const { business } = useOutletContext<{ business: Business }>();
  const { toast } = useToast();
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [acceptDialogOpen, setAcceptDialogOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<FoodOrder | null>(null);
  const [readyInMinutes, setReadyInMinutes] = useState("15");

  useEffect(() => {
    if (business) {
      loadOrders();
    }
  }, [business]);

  const loadOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("food_order")
        .select(`
          *,
          order_item (*)
        `)
        .eq("business_id", business.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading orders",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOrder = async () => {
    if (!selectedOrder) return;

    try {
      const minutes = parseInt(readyInMinutes);
      if (isNaN(minutes) || minutes < 1) {
        toast({
          variant: "destructive",
          title: "Invalid time",
          description: "Please enter a valid time in minutes",
        });
        return;
      }

      const { error } = await supabase
        .from("food_order")
        .update({
          status: "accepted",
          ready_in_minutes: minutes,
        })
        .eq("id", selectedOrder.id);

      if (error) throw error;

      toast({
        title: "Order accepted",
        description: `Order will be ready in ${minutes} minutes`,
      });

      setAcceptDialogOpen(false);
      setSelectedOrder(null);
      loadOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error accepting order",
        description: error.message,
      });
    }
  };

  const handleRejectOrder = async (order: FoodOrder) => {
    if (!confirm("Are you sure you want to reject this order?")) return;

    try {
      const { error } = await supabase
        .from("food_order")
        .update({ status: "rejected" })
        .eq("id", order.id);

      if (error) throw error;

      toast({
        title: "Order rejected",
        description: "The student will be notified",
      });

      loadOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error rejecting order",
        description: error.message,
      });
    }
  };

  const handleMarkReady = async (order: FoodOrder) => {
    try {
      const { error } = await supabase
        .from("food_order")
        .update({ status: "ready" })
        .eq("id", order.id);

      if (error) throw error;

      toast({
        title: "Order ready",
        description: "The student will be notified to collect",
      });

      loadOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating order",
        description: error.message,
      });
    }
  };

  const handleMarkCollected = async (order: FoodOrder) => {
    try {
      const { error } = await supabase
        .from("food_order")
        .update({ status: "collected" })
        .eq("id", order.id);

      if (error) throw error;

      toast({
        title: "Order completed",
        description: "Order has been marked as collected",
      });

      loadOrders();
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating order",
        description: error.message,
      });
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "accepted":
        return "default";
      case "ready":
        return "default";
      case "collected":
        return "outline";
      case "rejected":
      case "cancelled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const renderOrderCard = (order: FoodOrder) => {
    const itemsSummary = order.order_item
      .map((item) => `${item.quantity}× ${item.name}`)
      .join(", ");

    return (
      <Card key={order.id}>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-lg">
                Order #{order.id.substring(0, 8)}
              </CardTitle>
              <CardDescription>
                {new Date(order.created_at).toLocaleString()}
              </CardDescription>
            </div>
            <Badge variant={getStatusBadgeVariant(order.status)}>
              {order.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="text-sm font-medium mb-1">Items:</p>
            <p className="text-sm text-muted-foreground">{itemsSummary}</p>
          </div>

          {order.notes && (
            <div>
              <p className="text-sm font-medium mb-1">Notes:</p>
              <p className="text-sm text-muted-foreground">{order.notes}</p>
            </div>
          )}

          <div className="pt-2 border-t">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal:</span>
              <span>£{order.subtotal.toFixed(2)}</span>
            </div>
            {order.discount_amount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Discount:</span>
                <span>-£{order.discount_amount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-semibold mt-1">
              <span>Total to collect:</span>
              <span>£{order.total.toFixed(2)}</span>
            </div>
          </div>

          {order.ready_in_minutes && (
            <div className="text-sm text-muted-foreground">
              <Clock className="h-3 w-3 inline mr-1" />
              Ready in {order.ready_in_minutes} minutes
            </div>
          )}

          <div className="flex gap-2 pt-2">
            {order.status === "pending" && (
              <>
                <Button
                  onClick={() => {
                    setSelectedOrder(order);
                    setAcceptDialogOpen(true);
                  }}
                  className="flex-1"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Accept
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => handleRejectOrder(order)}
                  className="flex-1"
                >
                  <X className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </>
            )}

            {order.status === "accepted" && (
              <Button onClick={() => handleMarkReady(order)} className="w-full">
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark Ready
              </Button>
            )}

            {order.status === "ready" && (
              <Button onClick={() => handleMarkCollected(order)} className="w-full">
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark Collected
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const pendingOrders = orders.filter((o) => o.status === "pending");
  const inProgressOrders = orders.filter((o) => ["accepted", "ready"].includes(o.status));
  const completedOrders = orders.filter((o) => ["collected", "cancelled", "rejected"].includes(o.status));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Orders</h1>
        <p className="text-muted-foreground">View and manage student click & collect orders</p>
      </div>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending">
            Pending ({pendingOrders.length})
          </TabsTrigger>
          <TabsTrigger value="progress">
            In Progress ({inProgressOrders.length})
          </TabsTrigger>
          <TabsTrigger value="completed">
            Completed ({completedOrders.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending" className="space-y-4 mt-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
          ) : pendingOrders.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No pending orders</p>
                <p className="text-sm text-muted-foreground">New orders will appear here</p>
              </CardContent>
            </Card>
          ) : (
            pendingOrders.map(renderOrderCard)
          )}
        </TabsContent>

        <TabsContent value="progress" className="space-y-4 mt-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
          ) : inProgressOrders.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No orders in progress</p>
                <p className="text-sm text-muted-foreground">Accepted orders will appear here</p>
              </CardContent>
            </Card>
          ) : (
            inProgressOrders.map(renderOrderCard)
          )}
        </TabsContent>

        <TabsContent value="completed" className="space-y-4 mt-6">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
          ) : completedOrders.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No completed orders</p>
                <p className="text-sm text-muted-foreground">Completed orders will appear here</p>
              </CardContent>
            </Card>
          ) : (
            completedOrders.map(renderOrderCard)
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={acceptDialogOpen} onOpenChange={setAcceptDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept Order</DialogTitle>
            <DialogDescription>
              Set the estimated time for this order to be ready
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="ready-time">Ready in (minutes)</Label>
              <Select value={readyInMinutes} onValueChange={setReadyInMinutes}>
                <SelectTrigger id="ready-time">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 minutes</SelectItem>
                  <SelectItem value="10">10 minutes</SelectItem>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="20">20 minutes</SelectItem>
                  <SelectItem value="25">25 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAcceptDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAcceptOrder}>
              Accept Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
