import { BottomNav } from "@/components/student/BottomNav";
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ShoppingBag, MapPin, Clock, CheckCircle, XCircle } from "lucide-react";

interface FoodOrder {
  id: string;
  status: string;
  subtotal: number;
  discount_amount: number;
  total: number;
  notes: string | null;
  ready_in_minutes: number | null;
  created_at: string;
  business: {
    id: string;
    name: string;
    address: string | null;
    city: string | null;
    postcode: string | null;
  };
  order_item: {
    id: string;
    name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }[];
}

export default function StudentOrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [order, setOrder] = useState<FoodOrder | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrder();
  }, [id]);

  const loadOrder = async () => {
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        toast({
          variant: "destructive",
          title: "Not signed in",
          description: "Please log in to view your order",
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
            address,
            city,
            postcode
          ),
          order_item (
            id,
            name,
            unit_price,
            quantity,
            line_total
          )
        `)
        .eq("id", id)
        .eq("student_user_id", user.id)
        .single();

      if (error) throw error;
      setOrder(data);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading order",
        description: error.message,
      });
    } finally {
      setLoading(false);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-5 w-5" />;
      case "accepted":
      case "ready":
        return <Clock className="h-5 w-5" />;
      case "collected":
        return <CheckCircle className="h-5 w-5" />;
      case "rejected":
      case "cancelled":
        return <XCircle className="h-5 w-5" />;
      default:
        return <ShoppingBag className="h-5 w-5" />;
    }
  };

  const getStatusTitle = (status: string) => {
    switch (status) {
      case "pending":
        return "Order Placed";
      case "accepted":
        return "Order Accepted";
      case "ready":
        return "Ready for Pickup!";
      case "collected":
        return "Order Completed";
      case "rejected":
        return "Order Declined";
      case "cancelled":
        return "Order Cancelled";
      default:
        return "Order Status";
    }
  };

  const getStatusMessage = (order: FoodOrder) => {
    switch (order.status) {
      case "pending":
        return "Your order is pending confirmation from the business.";
      case "accepted":
        return order.ready_in_minutes
          ? `Your order is being prepared and will be ready in approximately ${order.ready_in_minutes} minutes.`
          : "Your order is being prepared.";
      case "ready":
        return "Your order is ready for pickup! Please collect it from the business.";
      case "collected":
        return "You have collected this order. We hope you enjoyed it!";
      case "rejected":
        return "Unfortunately, the business couldn't accept your order.";
      case "cancelled":
        return "This order was cancelled.";
      default:
        return "Order status is unknown.";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="text-center py-8 text-muted-foreground">Loading order...</div>
        </div>
        <BottomNav />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="max-w-2xl mx-auto px-4 py-6">
          <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-lg font-medium">Order not found</p>
              <p className="text-sm text-muted-foreground">This order doesn't exist or you don't have access to it</p>
            </CardContent>
          </Card>
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>

        {/* Status Card */}
        <Card className="border-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon(order.status)}
                <div>
                  <CardTitle>{getStatusTitle(order.status)}</CardTitle>
                  <CardDescription>Order #{order.id.substring(0, 8)}</CardDescription>
                </div>
              </div>
              <Badge variant={getStatusBadgeVariant(order.status)}>
                {order.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">{getStatusMessage(order)}</p>
          </CardContent>
        </Card>

        {/* Business Details */}
        <Card>
          <CardHeader>
            <CardTitle>Pickup Location</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="font-semibold">{order.business.name}</p>
              {order.business.address && (
                <div className="flex items-start gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <div>
                    <div>{order.business.address}</div>
                    {order.business.city && order.business.postcode && (
                      <div>{order.business.city}, {order.business.postcode}</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Order Items */}
        <Card>
          <CardHeader>
            <CardTitle>Order Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {order.order_item.map((item) => (
                <div key={item.id} className="flex justify-between items-start">
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">
                      £{item.unit_price.toFixed(2)} × {item.quantity}
                    </p>
                  </div>
                  <p className="font-semibold">£{item.line_total.toFixed(2)}</p>
                </div>
              ))}
            </div>

            {order.notes && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm font-medium mb-1">Your note:</p>
                <p className="text-sm text-muted-foreground">{order.notes}</p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Subtotal:</span>
                <span>£{order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-sm text-green-600">
                  <span>Student discount:</span>
                  <span>-£{order.discount_amount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-semibold text-lg pt-2 border-t">
                <span>Total to pay in-store:</span>
                <span>£{order.total.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Info */}
        <Card>
          <CardHeader>
            <CardTitle>Order Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order placed:</span>
              <span>{new Date(order.created_at).toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment:</span>
              <span>Pay in-store</span>
            </div>
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
