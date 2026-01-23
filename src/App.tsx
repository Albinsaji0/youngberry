import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "./components/ProtectedRoute";
import Login from "./pages/Login";
import StudentSignup from "./pages/StudentSignup";
import AdminSignup from "./pages/AdminSignup";
import CustomerSignup from "./pages/CustomerSignup";
import CustomerHome from "./pages/customer/Home";
import StudentHome from "./pages/student/Home";
import StudentDeals from "./pages/student/Deals";
import StudentMapView from "./pages/student/MapView";
import StudentIDPage from "./pages/student/IDPage";
import StudentSettings from "./pages/student/Settings";
import StudentProfile from "./pages/student/Profile";
import StudentFavourites from "./pages/student/Favourites";
import StudentFriends from "./pages/student/Friends";
import StudentFriendRequests from "./pages/student/FriendRequests";
import StudentFAQ from "./pages/student/FAQ";
import DealDetail from "./pages/student/DealDetail";
import PostDetail from "./pages/student/PostDetail";
import BusinessProfile from "./pages/student/BusinessProfile";
import StudentOrderMenu from "./pages/student/OrderMenu";
import StudentOrders from "./pages/student/Orders";
import StudentOrderDetail from "./pages/student/OrderDetail";
import TermsPage from "./pages/legal/Terms";
import PrivacyPage from "./pages/legal/Privacy";
import { BusinessLayout } from "./components/business/BusinessLayout";
import BusinessDashboard from "./pages/business/Dashboard";
import NewDeal from "./pages/business/NewDeal";
import BusinessBoosts from "./pages/business/Boosts";
import BusinessSettings from "./pages/business/Settings";
import BusinessInsights from "./pages/business/Insights";
import QRCodes from "./pages/business/QRCodes";
import BusinessMenu from "./pages/business/Menu";
import BusinessLoyalty from "./pages/business/Loyalty";
import BusinessOrders from "./pages/business/Orders";
import BusinessServices from "./pages/business/Services";
import BusinessBookings from "./pages/business/Bookings";
import BusinessTools from "./pages/business/Tools";
import BusinessPosts from "./pages/business/Posts";
import BusinessMedia from "./pages/business/Media";
import BusinessPostDetail from "./pages/business/PostDetail";
import BusinessSupport from "./pages/business/Support";
import BusinessRedemptions from "./pages/business/Redemptions";
import BusinessDealHistory from "./pages/business/DealHistory";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminBusinesses from "./pages/admin/Businesses";
import NewBusiness from "./pages/admin/NewBusiness";
import AdminReports from "./pages/admin/Reports";
import AdminBusinessDeals from "./pages/admin/BusinessDeals";
import AdminEditBusiness from "./pages/admin/EditBusiness";
import AdminUsers from "./pages/admin/Users";
import AdminAllDeals from "./pages/admin/AllDeals";
import AdminCategories from "./pages/admin/Categories";
import AdminSettings from "./pages/admin/Settings";
import AdminAuditLog from "./pages/admin/AuditLog";
import AdminAnnouncements from "./pages/admin/Announcements";
import AdminAreas from "./pages/admin/Areas";
import AdminSupportRequests from "./pages/admin/SupportRequests";
import AdminDeletionRequests from "./pages/admin/DeletionRequests";
import AdminOutreach from "./pages/admin/Outreach";
import AdminOutreachDetail from "./pages/admin/OutreachDetail";
import AdminOutreachOnboarding from "./pages/admin/OutreachOnboarding";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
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
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/signup/student" element={<StudentSignup />} />
            <Route path="/signup/customer" element={<CustomerSignup />} />
            {/* TESTING ONLY: Remove /signup/admin route before production */}
            <Route path="/signup/admin" element={<AdminSignup />} />
          
          <Route path="/student/home" element={<ProtectedRoute allowedRoles={["student"]}><StudentHome /></ProtectedRoute>} />
          <Route path="/student/deals" element={<ProtectedRoute allowedRoles={["student"]}><StudentDeals /></ProtectedRoute>} />
          <Route path="/student/deals/:id" element={<ProtectedRoute allowedRoles={["student"]}><DealDetail /></ProtectedRoute>} />
          <Route path="/student/map" element={<ProtectedRoute allowedRoles={["student"]}><StudentMapView /></ProtectedRoute>} />
          <Route path="/student/id" element={<ProtectedRoute allowedRoles={["student"]}><StudentIDPage /></ProtectedRoute>} />
          <Route path="/student/profile" element={<ProtectedRoute allowedRoles={["student"]}><StudentProfile /></ProtectedRoute>} />
          <Route path="/student/favourites" element={<ProtectedRoute allowedRoles={["student"]}><StudentFavourites /></ProtectedRoute>} />
          <Route path="/student/friends" element={<ProtectedRoute allowedRoles={["student"]}><StudentFriends /></ProtectedRoute>} />
          <Route path="/student/friend-requests" element={<ProtectedRoute allowedRoles={["student"]}><StudentFriendRequests /></ProtectedRoute>} />
          <Route path="/student/faq" element={<ProtectedRoute allowedRoles={["student"]}><StudentFAQ /></ProtectedRoute>} />
          <Route path="/student/settings" element={<ProtectedRoute allowedRoles={["student"]}><StudentSettings /></ProtectedRoute>} />
          <Route path="/student/settings" element={<ProtectedRoute allowedRoles={["student"]}><StudentSettings /></ProtectedRoute>} />
          <Route path="/student/order" element={<ProtectedRoute allowedRoles={["student"]}><StudentOrderMenu /></ProtectedRoute>} />
          <Route path="/student/orders" element={<ProtectedRoute allowedRoles={["student"]}><StudentOrders /></ProtectedRoute>} />
          <Route path="/student/orders/:id" element={<ProtectedRoute allowedRoles={["student"]}><StudentOrderDetail /></ProtectedRoute>} />
          <Route path="/student/posts/:postId" element={<ProtectedRoute allowedRoles={["student"]}><PostDetail /></ProtectedRoute>} />
          <Route path="/student/business/:businessId" element={<ProtectedRoute allowedRoles={["student"]}><BusinessProfile /></ProtectedRoute>} />
          
          {/* Customer routes */}
          <Route path="/customer/home" element={<ProtectedRoute allowedRoles={["customer"]}><CustomerHome /></ProtectedRoute>} />
          
          {/* Legal pages */}
          <Route path="/legal/terms" element={<TermsPage />} />
          <Route path="/legal/privacy" element={<PrivacyPage />} />
          
          <Route path="/business" element={<ProtectedRoute allowedRoles={["business"]}><BusinessLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<BusinessDashboard />} />
            <Route path="deals/new" element={<NewDeal />} />
            <Route path="deals/:id" element={<BusinessDealHistory />} />
            <Route path="deals/:id/edit" element={<NewDeal />} />
            <Route path="menu" element={<BusinessMenu />} />
            <Route path="loyalty" element={<BusinessLoyalty />} />
            <Route path="orders" element={<BusinessOrders />} />
            <Route path="services" element={<BusinessServices />} />
            <Route path="bookings" element={<BusinessBookings />} />
            <Route path="boosts" element={<BusinessBoosts />} />
            <Route path="insights" element={<BusinessInsights />} />
            <Route path="redemptions" element={<BusinessRedemptions />} />
            <Route path="qr" element={<QRCodes />} />
            <Route path="tools" element={<BusinessTools />} />
            <Route path="posts" element={<BusinessPosts />} />
            <Route path="posts/:postId" element={<BusinessPostDetail />} />
            <Route path="media" element={<BusinessMedia />} />
            <Route path="support" element={<BusinessSupport />} />
            <Route path="settings" element={<BusinessSettings />} />
          </Route>
          
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute allowedRoles={["admin"]}><AdminUsers /></ProtectedRoute>} />
          <Route path="/admin/businesses" element={<ProtectedRoute allowedRoles={["admin"]}><AdminBusinesses /></ProtectedRoute>} />
          <Route path="/admin/businesses/new" element={<ProtectedRoute allowedRoles={["admin"]}><NewBusiness /></ProtectedRoute>} />
          <Route path="/admin/businesses/:id/deals" element={<ProtectedRoute allowedRoles={["admin"]}><AdminBusinessDeals /></ProtectedRoute>} />
          <Route path="/admin/businesses/:id/edit" element={<ProtectedRoute allowedRoles={["admin"]}><AdminEditBusiness /></ProtectedRoute>} />
          <Route path="/admin/deals" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAllDeals /></ProtectedRoute>} />
          <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={["admin"]}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin/categories" element={<ProtectedRoute allowedRoles={["admin"]}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={["admin"]}><AdminSettings /></ProtectedRoute>} />
          <Route path="/admin/areas" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAreas /></ProtectedRoute>} />
          <Route path="/admin/support" element={<ProtectedRoute allowedRoles={["admin"]}><AdminSupportRequests /></ProtectedRoute>} />
          <Route path="/admin/deletion-requests" element={<ProtectedRoute allowedRoles={["admin"]}><AdminDeletionRequests /></ProtectedRoute>} />
          <Route path="/admin/audit-log" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAuditLog /></ProtectedRoute>} />
          <Route path="/admin/announcements" element={<ProtectedRoute allowedRoles={["admin"]}><AdminAnnouncements /></ProtectedRoute>} />
          <Route path="/admin/outreach" element={<ProtectedRoute allowedRoles={["admin"]}><AdminOutreach /></ProtectedRoute>} />
          <Route path="/admin/outreach/:id" element={<ProtectedRoute allowedRoles={["admin"]}><AdminOutreachDetail /></ProtectedRoute>} />
          <Route path="/admin/outreach/:id/onboarding" element={<ProtectedRoute allowedRoles={["admin"]}><AdminOutreachOnboarding /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
