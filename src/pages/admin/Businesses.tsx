import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Eye, Edit, Ban, CheckCircle, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";

interface Business {
  id: string;
  name: string;
  owner_user_id: string;
  postcode_area: string | null;
  city: string | null;
  category: string | null;
  is_suspended: boolean;
  is_verified: boolean;
  owner_email?: string;
  active_deals_count?: number;
}

export default function AdminBusinesses() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(null);
  const [showActionDialog, setShowActionDialog] = useState(false);
  const [actionType, setActionType] = useState<"suspend" | "verify" | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    loadBusinesses();
  }, []);

  useEffect(() => {
    // Filter businesses when selections change
    let filtered = [...businesses];
    
    if (selectedArea !== "all") {
      filtered = filtered.filter(b => b.postcode_area === selectedArea);
    }
    
    if (selectedCategory !== "all") {
      filtered = filtered.filter(b => b.category === selectedCategory);
    }
    
    if (selectedStatus !== "all") {
      if (selectedStatus === "suspended") {
        filtered = filtered.filter(b => b.is_suspended);
      } else if (selectedStatus === "active") {
        filtered = filtered.filter(b => !b.is_suspended);
      } else if (selectedStatus === "verified") {
        filtered = filtered.filter(b => b.is_verified);
      }
    }
    
    setFilteredBusinesses(filtered);
  }, [selectedArea, selectedCategory, selectedStatus, businesses]);

  const loadBusinesses = async () => {
    try {
      // Fetch all businesses
      const { data: businessData, error: businessError } = await supabase
        .from("business")
        .select("*")
        .order("name");

      if (businessError) throw businessError;

      if (businessData) {
        // Fetch owner emails from profiles
        const businessesWithDetails = await Promise.all(
          businessData.map(async (business) => {
            // Get owner email
            const { data: profileData } = await supabase
              .from("profiles")
              .select("email")
              .eq("user_id", business.owner_user_id)
              .maybeSingle();

            // Get active deals count
            const { count: dealsCount } = await supabase
              .from("deal")
              .select("id", { count: "exact", head: true })
              .eq("business_id", business.id)
              .eq("status", "active");

            return {
              ...business,
              owner_email: profileData?.email || "N/A",
              active_deals_count: dealsCount || 0,
            };
          })
        );

        setBusinesses(businessesWithDetails);
        setFilteredBusinesses(businessesWithDetails);
      }
    } catch (error) {
      console.error("Error loading businesses:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get unique values for filtering
  const uniqueAreas = Array.from(new Set(businesses.map(b => b.postcode_area).filter(Boolean))).sort();
  const uniqueCategories = Array.from(new Set(businesses.map(b => b.category).filter(Boolean))).sort();

  const handleToggleSuspend = async () => {
    if (!selectedBusiness) return;

    const newSuspendedState = !selectedBusiness.is_suspended;

    try {
      const { error } = await supabase
        .from("business")
        .update({
          is_suspended: newSuspendedState,
          suspended_at: newSuspendedState ? new Date().toISOString() : null
        })
        .eq("id", selectedBusiness.id);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_log").insert({
        admin_user_id: (await supabase.auth.getUser()).data.user?.id,
        action_type: newSuspendedState ? "suspend_business" : "unsuspend_business",
        entity_type: "business",
        entity_id: selectedBusiness.id,
        metadata: { name: selectedBusiness.name }
      });

      toast({
        title: newSuspendedState ? "Business suspended" : "Business unsuspended",
        description: `${selectedBusiness.name} has been ${newSuspendedState ? 'suspended' : 'unsuspended'}`
      });

      setShowActionDialog(false);
      setSelectedBusiness(null);
      loadBusinesses();
    } catch (error) {
      console.error("Error updating business:", error);
      toast({
        title: "Error updating business",
        variant: "destructive"
      });
    }
  };

  const handleToggleVerify = async () => {
    if (!selectedBusiness) return;

    const newVerifiedState = !selectedBusiness.is_verified;

    try {
      const { error } = await supabase
        .from("business")
        .update({ is_verified: newVerifiedState })
        .eq("id", selectedBusiness.id);

      if (error) throw error;

      // Log audit
      await supabase.from("audit_log").insert({
        admin_user_id: (await supabase.auth.getUser()).data.user?.id,
        action_type: newVerifiedState ? "verify_business" : "unverify_business",
        entity_type: "business",
        entity_id: selectedBusiness.id,
        metadata: { name: selectedBusiness.name }
      });

      toast({
        title: newVerifiedState ? "Business verified" : "Verification removed",
        description: `${selectedBusiness.name} is now ${newVerifiedState ? 'verified' : 'unverified'}`
      });

      setShowActionDialog(false);
      setSelectedBusiness(null);
      loadBusinesses();
    } catch (error) {
      console.error("Error updating business:", error);
      toast({
        title: "Error updating business",
        variant: "destructive"
      });
    }
  };

  const getBusinessStatus = (business: Business) => {
    const badges = [];
    
    if (business.is_suspended) {
      badges.push(<Badge key="suspended" variant="destructive">Suspended</Badge>);
    }
    
    if (business.is_verified) {
      badges.push(<Badge key="verified" variant="default" className="flex items-center gap-1">
        <ShieldCheck className="h-3 w-3" />
        Verified
      </Badge>);
    }
    
    if (!business.active_deals_count || business.active_deals_count === 0) {
      badges.push(<Badge key="nodeals" variant="secondary">No deals</Badge>);
    }
    
    if (badges.length === 0) {
      badges.push(<Badge key="active" variant="outline">Active</Badge>);
    }
    
    return <div className="flex gap-1 flex-wrap">{badges}</div>;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <AdminPageHeader title="Business Management" subtitle="Manage all platform businesses" />
        <div className="flex justify-end items-center gap-2">
          <Button asChild>
            <Link to="/admin/businesses/new">Add Business</Link>
          </Button>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {uniqueAreas.length > 0 && (
                <Select value={selectedArea} onValueChange={setSelectedArea}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by area" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Areas</SelectItem>
                    {uniqueAreas.map((area) => (
                      <SelectItem key={area} value={area!}>
                        {area}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {uniqueCategories.length > 0 && (
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter by category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {uniqueCategories.map((category) => (
                      <SelectItem key={category} value={category!}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                  <SelectItem value="verified">Verified</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>All Businesses ({filteredBusinesses.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Loading businesses...</p>
            ) : filteredBusinesses.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                {selectedArea === "all" ? "No businesses yet" : `No businesses in ${selectedArea}`}
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Business Name</TableHead>
                    <TableHead>Owner Email</TableHead>
                    <TableHead>Area</TableHead>
                    <TableHead>Active Deals</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredBusinesses.map((business) => (
                    <TableRow key={business.id}>
                      <TableCell className="font-medium">{business.name}</TableCell>
                      <TableCell>{business.owner_email}</TableCell>
                      <TableCell>
                        {business.postcode_area || business.city || "—"}
                      </TableCell>
                      <TableCell>{business.active_deals_count}</TableCell>
                      <TableCell>{getBusinessStatus(business)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <Link to={`/admin/businesses/${business.id}/deals`}>
                              <Eye className="h-4 w-4 mr-1" />
                              Deals
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                          >
                            <Link to={`/admin/businesses/${business.id}/edit`}>
                              <Edit className="h-4 w-4 mr-1" />
                              Edit
                            </Link>
                          </Button>
                          <Button
                            variant={business.is_suspended ? "default" : "destructive"}
                            size="sm"
                            onClick={() => {
                              setSelectedBusiness(business);
                              setActionType("suspend");
                              setShowActionDialog(true);
                            }}
                          >
                            {business.is_suspended ? (
                              <><CheckCircle className="h-4 w-4" /></>
                            ) : (
                              <><Ban className="h-4 w-4" /></>
                            )}
                          </Button>
                          <Button
                            variant={business.is_verified ? "secondary" : "default"}
                            size="sm"
                            onClick={() => {
                              setSelectedBusiness(business);
                              setActionType("verify");
                              setShowActionDialog(true);
                            }}
                          >
                            <ShieldCheck className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Action Dialog */}
        <AlertDialog open={showActionDialog} onOpenChange={setShowActionDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {actionType === "suspend" 
                  ? (selectedBusiness?.is_suspended ? "Unsuspend Business" : "Suspend Business")
                  : (selectedBusiness?.is_verified ? "Remove Verification" : "Verify Business")
                }
              </AlertDialogTitle>
              <AlertDialogDescription>
                {actionType === "suspend" 
                  ? (selectedBusiness?.is_suspended 
                      ? `Are you sure you want to unsuspend ${selectedBusiness?.name}?`
                      : `Are you sure you want to suspend ${selectedBusiness?.name}? Their deals will not be visible to students.`)
                  : (selectedBusiness?.is_verified
                      ? `Are you sure you want to remove verification from ${selectedBusiness?.name}?`
                      : `Are you sure you want to verify ${selectedBusiness?.name}? This will show a verified badge to students.`)
                }
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={actionType === "suspend" ? handleToggleSuspend : handleToggleVerify}>
                Confirm
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
