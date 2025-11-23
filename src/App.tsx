import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import StudentSignup from "./pages/StudentSignup";
import AdminSignup from "./pages/AdminSignup";
import StudentHome from "./pages/student/Home";
import StudentCategories from "./pages/student/Categories";
import StudentMapView from "./pages/student/MapView";
import StudentIDPage from "./pages/student/IDPage";
import StudentSettings from "./pages/student/Settings";
import DealDetail from "./pages/student/DealDetail";
import BusinessDashboard from "./pages/business/Dashboard";
import NewDeal from "./pages/business/NewDeal";
import BusinessBoosts from "./pages/business/Boosts";
import BusinessSettings from "./pages/business/Settings";
import BusinessInsights from "./pages/business/Insights";
import QRCodes from "./pages/business/QRCodes";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminBusinesses from "./pages/admin/Businesses";
import NewBusiness from "./pages/admin/NewBusiness";
import AdminReports from "./pages/admin/Reports";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup/student" element={<StudentSignup />} />
            {/* TESTING ONLY: Remove /signup/admin route before production */}
            <Route path="/signup/admin" element={<AdminSignup />} />
          
          <Route path="/student/home" element={<ProtectedRoute allowedRoles={["student"]}><StudentHome /></ProtectedRoute>} />
          <Route path="/student/deals/:id" element={<ProtectedRoute allowedRoles={["student"]}><DealDetail /></ProtectedRoute>} />
          <Route path="/student/categories" element={<ProtectedRoute allowedRoles={["student"]}><StudentCategories /></ProtectedRoute>} />
          <Route path="/student/map" element={<ProtectedRoute allowedRoles={["student"]}><StudentMapView /></ProtectedRoute>} />
          <Route path="/student/id" element={<ProtectedRoute allowedRoles={["student"]}><StudentIDPage /></ProtectedRoute>} />
          <Route path="/student/settings" element={<ProtectedRoute allowedRoles={["student"]}><StudentSettings /></ProtectedRoute>} />
          
          <Route path="/business/dashboard" element={<ProtectedRoute allowedRoles={["business"]}><BusinessDashboard /></ProtectedRoute>} />
          <Route path="/business/deals/new" element={<ProtectedRoute allowedRoles={["business"]}><NewDeal /></ProtectedRoute>} />
          <Route path="/business/boosts" element={<ProtectedRoute allowedRoles={["business"]}><BusinessBoosts /></ProtectedRoute>} />
          <Route path="/business/insights" element={<ProtectedRoute allowedRoles={["business"]}><BusinessInsights /></ProtectedRoute>} />
          <Route path="/business/qr" element={<ProtectedRoute allowedRoles={["business"]}><QRCodes /></ProtectedRoute>} />
          <Route path="/business/settings" element={<ProtectedRoute allowedRoles={["business"]}><BusinessSettings /></ProtectedRoute>} />
          
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/businesses" element={<ProtectedRoute allowedRoles={["admin"]}><AdminBusinesses /></ProtectedRoute>} />
          <Route path="/admin/businesses/new" element={<ProtectedRoute allowedRoles={["admin"]}><NewBusiness /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={["admin"]}><AdminReports /></ProtectedRoute>} />
          
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
