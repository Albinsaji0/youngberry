import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Flag, ExternalLink, Mail } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface Report {
  id: string;
  deal_id: string;
  student_user_id: string;
  business_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  deal: {
    title: string;
  };
  business: {
    name: string;
  };
}

export default function AdminReports() {
  const navigate = useNavigate();
  const [reports, setReports] = useState<Report[]>([]);
  const [filteredReports, setFilteredReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    if (statusFilter === "all") {
      setFilteredReports(reports);
    } else {
      setFilteredReports(reports.filter((r) => r.status === statusFilter));
    }
  }, [statusFilter, reports]);

  const fetchReports = async () => {
    try {
      const { data, error } = await supabase
        .from("deal_report")
        .select(`
          *,
          deal:deal_id (title),
          business:business_id (name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setReports(data || []);
      setFilteredReports(data || []);
    } catch (error) {
      console.error("Error fetching reports:", error);
      toast({
        title: "Error",
        description: "Couldn't load reports. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (reportId: string, newStatus: string) => {
    setUpdatingStatus(true);
    try {
      const { error } = await supabase
        .from("deal_report")
        .update({ status: newStatus })
        .eq("id", reportId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Report marked as ${newStatus}.`,
      });

      // Update local state
      setReports((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status: newStatus } : r))
      );

      if (selectedReport?.id === reportId) {
        setSelectedReport({ ...selectedReport, status: newStatus });
      }
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Couldn't update status. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "open":
        return "destructive";
      case "reviewed":
        return "default";
      case "closed":
        return "secondary";
      default:
        return "default";
    }
  };

  const openReportDetail = (report: Report) => {
    setSelectedReport(report);
    setDetailDialogOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-10 bg-muted rounded w-1/4"></div>
            <div className="h-64 bg-muted rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Flag className="h-8 w-8" />
            Deal Reports
          </h1>
          <div className="flex items-center gap-4">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Reports</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <p className="text-muted-foreground">
                {statusFilter === "all"
                  ? "No reports yet."
                  : `No ${statusFilter} reports.`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>
                {filteredReports.length} {filteredReports.length === 1 ? "Report" : "Reports"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredReports.map((report, index) => (
                  <div key={report.id}>
                    {index > 0 && <Separator className="my-4" />}
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="flex items-start gap-3 mb-2">
                          <Badge variant={getStatusColor(report.status)} className="mt-1">
                            {report.status}
                          </Badge>
                          <div>
                            <h3 className="font-semibold mb-1">{report.deal.title}</h3>
                            <p className="text-sm text-muted-foreground mb-1">
                              Business: {report.business.name}
                            </p>
                            <p className="text-sm">
                              <span className="font-medium">Reason:</span> {report.reason}
                            </p>
                            {report.details && (
                              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                                {report.details}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openReportDetail(report)}
                          >
                            View Details
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => navigate(`/admin/businesses`)}
                          >
                            <ExternalLink className="h-3 w-3 mr-1" />
                            View Business
                          </Button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground mb-3">
                          {new Date(report.created_at).toLocaleDateString()}
                        </p>
                        <Select
                          value={report.status}
                          onValueChange={(value) => handleUpdateStatus(report.id, value)}
                          disabled={updatingStatus}
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="reviewed">Reviewed</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Report Detail Dialog */}
        <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Report Details</DialogTitle>
            </DialogHeader>
            {selectedReport && (
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Deal Information</h3>
                  <p className="text-sm">
                    <span className="font-medium">Title:</span> {selectedReport.deal.title}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Business:</span> {selectedReport.business.name}
                  </p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">Reporter</h3>
                  <p className="text-sm flex items-center gap-2">
                    <Mail className="h-4 w-4 text-muted-foreground" />
                    User ID: {selectedReport.student_user_id}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Reported: {new Date(selectedReport.created_at).toLocaleString()}
                  </p>
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">Issue Details</h3>
                  <p className="text-sm mb-2">
                    <span className="font-medium">Reason:</span> {selectedReport.reason}
                  </p>
                  {selectedReport.details && (
                    <div className="bg-muted/50 rounded p-3">
                      <p className="text-sm whitespace-pre-wrap">{selectedReport.details}</p>
                    </div>
                  )}
                </div>
                <Separator />
                <div>
                  <h3 className="font-semibold mb-2">Status</h3>
                  <Select
                    value={selectedReport.status}
                    onValueChange={(value) => handleUpdateStatus(selectedReport.id, value)}
                    disabled={updatingStatus}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="open">Open</SelectItem>
                      <SelectItem value="reviewed">Reviewed</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
