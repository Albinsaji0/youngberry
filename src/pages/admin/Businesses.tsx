import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, Edit } from "lucide-react";

interface Business {
  id: string;
  name: string;
  owner_user_id: string;
  postcode_area: string | null;
  city: string | null;
  owner_email?: string;
  active_deals_count?: number;
}

export default function AdminBusinesses() {
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [filteredBusinesses, setFilteredBusinesses] = useState<Business[]>([]);
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBusinesses();
  }, []);

  useEffect(() => {
    // Filter businesses when area selection changes
    if (selectedArea === "all") {
      setFilteredBusinesses(businesses);
    } else {
      setFilteredBusinesses(businesses.filter(b => b.postcode_area === selectedArea));
    }
  }, [selectedArea, businesses]);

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

  // Get unique areas for filtering
  const uniqueAreas = Array.from(new Set(businesses.map(b => b.postcode_area).filter(Boolean))).sort();

  const getBusinessStatus = (business: Business) => {
    if (!business.active_deals_count || business.active_deals_count === 0) {
      return <Badge variant="secondary">No deals</Badge>;
    }
    return <Badge variant="default">Active</Badge>;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-bold">Manage Businesses</h1>
          <div className="flex gap-3">
            <Button asChild>
              <Link to="/admin/businesses/new">Add Business</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/admin/dashboard">Back to Dashboard</Link>
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>All Businesses</CardTitle>
              {uniqueAreas.length > 0 && (
                <Select value={selectedArea} onValueChange={setSelectedArea}>
                  <SelectTrigger className="w-[200px]">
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
            </div>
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
                              View Deals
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
                        </div>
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
