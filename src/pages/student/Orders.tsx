import { BottomNav } from "@/components/student/BottomNav";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ShoppingBag, Clock, CheckCircle, XCircle } from "lucide-react";

interface FoodOrder {
  id: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  total: number;
  ready_in_minutes: number | null;
  created_at: string;
  business: {
    id: string;
    name: string;
    address: string | null;
  };
  order_item: {
    name: string;
    quantity: number;
  }[];
}

export default function StudentOrders() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [orders, setOrders] = useState<FoodOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        toast({
          variant: "destructive",
          title: "Not signed in",
          description: "Please log in to view your orders",
        });
        return;
      }

      const { data, error } = await supabase
        .from("food_order")
        .select(`
          *,
          business:business_id (
            id,
            name,
            address
          ),
          order_item (
            name,
            quantity
          )
        `)
        .eq("student_user_id", user.id)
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4" />;
      case "accepted":
      case "ready":
        return <Clock className="h-4 w-4" />;
      case "collected":
        return <CheckCircle className="h-4 w-4" />;
      case "rejected":
      case "cancelled":
        return <XCircle className="h-4 w-4" />;
      default:
        return <ShoppingBag className="h-4 w-4" />;
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "accepted":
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

  const getStatusMessage = (order: FoodOrder) => {
    switch (order.status) {
      case "pending":
        return "Waiting for confirmation";
      case "accepted":
        return order.ready_in_minutes
          ? `Being prepared - Ready in ${order.ready_in_minutes} min`
          : "Being prepared";
      case "ready":
        return "Ready for pickup!";
      case "collected":
        return "Completed";
      case "rejected":
        return "Order was declined";
      case "cancelled":
        return "Order was cancelled";
      default:
        return "Status unknown";
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="text-3xl font-bold">My Orders</h1>
          <p className="text-muted-foreground">Track your click & collect orders</p>
        </div>

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
        ) : orders.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-lg font-medium">No orders yet</p>
              <p className="text-sm text-muted-foreground">Your orders will appear here</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const itemsSummary = order.order_item
                .map((item) => `${item.quantity}× ${item.name}`)
                .join(", ");

              return (
                <Card
                  key={order.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigate(`/student/orders/${order.id}`)}
                >
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <CardTitle className="text-lg">{order.business.name}</CardTitle>
                        <CardDescription>
                          {new Date(order.created_at).toLocaleString()}
                        </CardDescription>
                      </div>
                      <Badge variant={getStatusBadgeVariant(order.status)} className="ml-2">
                        <span className="mr-1">{getStatusIcon(order.status)}</span>
                        {order.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <p className="text-sm text-muted-foreground">{itemsSummary}</p>
                    </div>

                    {order.status === "ready" && (
                      <div className="bg-primary/10 p-3 rounded-md">
                        <p className="text-sm font-medium text-primary flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          {getStatusMessage(order)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Go to {order.business.name} to collect your order
                        </p>
                      </div>
                    )}

                    {order.status === "accepted" && order.ready_in_minutes && (
                      <div className="bg-blue-50 dark:bg-blue-950/20 p-3 rounded-md">
                        <p className="text-sm font-medium flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          {getStatusMessage(order)}
                        </p>
                      </div>
                    )}

                    {order.status === "pending" && (
                      <p className="text-sm text-muted-foreground">{getStatusMessage(order)}</p>
                    )}

                    <div className="pt-2 border-t flex justify-between items-center">
                      <span className="text-sm text-muted-foreground">Total:</span>
                      <span className="font-semibold">£{order.total.toFixed(2)}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
