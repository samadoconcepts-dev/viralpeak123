import RouteSeo from "@/components/RouteSeo";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { WalletProvider } from "@/contexts/WalletContext";
import { NotificationsProvider } from "@/contexts/NotificationsContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminRoute from "@/components/AdminRoute";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import DashboardOrders from "./pages/DashboardOrders";
import DashboardServicesPage from "./pages/DashboardServicesPage";
import SocialBoostVirtualNumbers from "./pages/SocialBoostVirtualNumbers";
import SocialBoostOtpNumbers from "./pages/SocialBoostOtpNumbers";
import SocialBoostEsim from "./pages/SocialBoostEsim";
import SocialBoostTempEmail from "./pages/SocialBoostTempEmail";
import DashboardAnalytics from "./pages/DashboardAnalytics";
import DashboardWallet from "./pages/DashboardWallet";
import DashboardSubscription from "./pages/DashboardSubscription";
import DashboardAffiliate from "./pages/DashboardAffiliate";
import DashboardApiPage from "./pages/DashboardApiPage";
import DashboardSettingsPage from "./pages/DashboardSettingsPage";
import Services from "./pages/Services";
import Pricing from "./pages/Pricing";
import ApiDocs from "./pages/ApiDocs";
import About from "./pages/About";
import Contact from "./pages/Contact";
import HelpFaq from "./pages/HelpFaq";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsConditions from "./pages/TermsConditions";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminServices from "./pages/admin/AdminServices";
import AdminPricing from "./pages/admin/AdminPricing";
import AdminProviders from "./pages/admin/AdminProviders";
import AdminServiceMappings from "./pages/admin/AdminServiceMappings";
import AdminApiDashboard from "./pages/admin/AdminApiDashboard";
import AdminMarkup from "./pages/admin/AdminMarkup";
import AdminAudit from "./pages/admin/AdminAudit";
import AdminSupport from "./pages/admin/AdminSupport";
import WhatsAppChat from "@/components/WhatsAppChat";
import ScrollToTopButton from "@/components/ScrollToTopButton";

const queryClient = new QueryClient();


const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <WalletProvider>
            <NotificationsProvider>
              <RouteSeo />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/auth" element={<Auth />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsConditions />} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/dashboard/orders" element={<ProtectedRoute><DashboardOrders /></ProtectedRoute>} />
                <Route path="/dashboard/services" element={<ProtectedRoute><DashboardServicesPage /></ProtectedRoute>} />
                <Route path="/dashboard/social-boost/virtual-numbers" element={<ProtectedRoute><SocialBoostVirtualNumbers /></ProtectedRoute>} />
                {/* Retired duplicate page: keep the old link working */}
                <Route path="/dashboard/social-boost/long-term-numbers" element={<Navigate to="/dashboard/social-boost/virtual-numbers" replace />} />
                <Route path="/dashboard/social-boost/otp-numbers" element={<ProtectedRoute><SocialBoostOtpNumbers /></ProtectedRoute>} />
                <Route path="/dashboard/social-boost/esim" element={<ProtectedRoute><SocialBoostEsim /></ProtectedRoute>} />
                <Route path="/dashboard/social-boost/temp-email" element={<ProtectedRoute><SocialBoostTempEmail /></ProtectedRoute>} />
                <Route path="/dashboard/analytics" element={<ProtectedRoute><DashboardAnalytics /></ProtectedRoute>} />
                <Route path="/dashboard/subscription" element={<ProtectedRoute><DashboardSubscription /></ProtectedRoute>} />
                <Route path="/dashboard/wallet" element={<ProtectedRoute><DashboardWallet /></ProtectedRoute>} />
                <Route path="/dashboard/affiliate" element={<ProtectedRoute><DashboardAffiliate /></ProtectedRoute>} />
                <Route path="/dashboard/api" element={<ProtectedRoute><DashboardApiPage /></ProtectedRoute>} />
                <Route path="/dashboard/settings" element={<ProtectedRoute><DashboardSettingsPage /></ProtectedRoute>} />
                <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
                <Route path="/services" element={<Services />} />
                <Route path="/pricing" element={<Pricing />} />
                <Route path="/api-docs" element={<ApiDocs />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/help" element={<HelpFaq />} />
                <Route path="/admin" element={<AdminRoute><AdminOverview /></AdminRoute>} />
                <Route path="/admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
                <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
                <Route path="/admin/analytics" element={<AdminRoute><AdminAnalytics /></AdminRoute>} />
                <Route path="/admin/services" element={<AdminRoute><AdminServices /></AdminRoute>} />
                <Route path="/admin/pricing" element={<AdminRoute><AdminPricing /></AdminRoute>} />
                <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
                <Route path="/admin/providers" element={<AdminRoute><AdminProviders /></AdminRoute>} />
                <Route path="/admin/mappings" element={<AdminRoute><AdminServiceMappings /></AdminRoute>} />
                <Route path="/admin/api" element={<AdminRoute><AdminApiDashboard /></AdminRoute>} />
                <Route path="/admin/markup" element={<AdminRoute><AdminMarkup /></AdminRoute>} />
                <Route path="/admin/audit" element={<AdminRoute><AdminAudit /></AdminRoute>} />
                <Route path="/admin/support" element={<AdminRoute><AdminSupport /></AdminRoute>} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </NotificationsProvider>
            <WhatsAppChat />
            <ScrollToTopButton />
          </WalletProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
