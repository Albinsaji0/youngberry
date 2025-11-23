import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Loader2, QrCode } from "lucide-react";

interface Business {
  id: string;
  name: string;
}

interface PromoCode {
  id: string;
  code: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

export default function QRCodes() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCodeDescription, setNewCodeDescription] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    loadBusinessAndCodes();
  }, []);

  const loadBusinessAndCodes = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("id, name")
        .eq("owner_user_id", user.id)
        .single();

      if (businessError) throw businessError;
      setBusiness(businessData);

      await loadPromoCodes(businessData.id);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error loading data",
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const loadPromoCodes = async (businessId: string) => {
    const { data, error } = await supabase
      .from("promo_code")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    setPromoCodes(data || []);
  };

  const generateRandomCode = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "YB-";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleGenerateCode = async () => {
    if (!business) return;

    try {
      const code = generateRandomCode();

      const { error } = await supabase
        .from("promo_code")
        .insert({
          business_id: business.id,
          code,
          description: newCodeDescription || null,
        });

      if (error) throw error;

      toast({
        title: "Code generated",
        description: `Promo code ${code} created successfully.`,
      });

      setNewCodeDescription("");
      setIsDialogOpen(false);
      await loadPromoCodes(business.id);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error generating code",
        description: error.message,
      });
    }
  };

  const handleToggleCode = async (id: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from("promo_code")
        .update({ is_active: !currentStatus })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: currentStatus ? "Code deactivated" : "Code activated",
      });

      if (business) {
        await loadPromoCodes(business.id);
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error updating code",
        description: error.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const qrUrl = business ? `https://youngberry.app/redeem?businessId=${business.id}` : "";

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">QR & Codes</h1>

      <div className="space-y-6">
        {/* In-store QR */}
        <Card>
          <CardHeader>
            <CardTitle>In-Store QR Code</CardTitle>
            <CardDescription>
              For future in-store redemptions. Students will scan this to redeem deals.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center gap-4">
              <div className="bg-background border-4 border-primary p-8 rounded-lg">
                <QrCode className="h-48 w-48 text-primary" />
              </div>
              <p className="text-sm text-muted-foreground text-center max-w-md">
                In the future, students will scan this in-store to redeem deals. For now, use the
                student's in-app redemption screen.
              </p>
              <code className="text-xs bg-muted px-3 py-1 rounded">{qrUrl}</code>
            </div>
          </CardContent>
        </Card>

        {/* Online Codes */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Online Promo Codes</CardTitle>
                <CardDescription>
                  Generate codes for online redemptions on your website or ecommerce platform.
                </CardDescription>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>Generate New Code</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Generate Promo Code</DialogTitle>
                    <DialogDescription>
                      Create a new promo code for your business.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="description">Description (optional)</Label>
                      <Input
                        id="description"
                        value={newCodeDescription}
                        onChange={(e) => setNewCodeDescription(e.target.value)}
                        placeholder="e.g., Spring Sale, Student Discount"
                      />
                    </div>
                    <Button onClick={handleGenerateCode} className="w-full">
                      Generate Code
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent>
            {promoCodes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No promo codes yet. Click "Generate New Code" to create one.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Code</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {promoCodes.map((code) => (
                    <TableRow key={code.id}>
                      <TableCell className="font-mono font-semibold">{code.code}</TableCell>
                      <TableCell>{code.description || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={code.is_active ? "default" : "secondary"}>
                          {code.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(code.created_at).toLocaleDateString("en-GB")}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleCode(code.id, code.is_active)}
                        >
                          {code.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
