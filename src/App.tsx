import { lazy, Suspense } from "react";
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
const Index = lazy(() => import("./pages/Index"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const DashboardOrders = lazy(() => import("./pages/DashboardOrders"));
const DashboardServicesPage = lazy(() => import("./pages/DashboardServicesPage"));
const SocialBoostVirtualNumbers = lazy(() => import("./pages/SocialBoostVirtualNumbers"));
const SocialBoostOtpNumbers = lazy(() => import("./pages/SocialBoostOtpNumbers"));
const SocialBoostEsim = lazy(() => import("./pages/SocialBoostEsim"));
const SocialBoostTempEmail = lazy(() => import("./pages/SocialBoostTempEmail"));
const DashboardAnalytics = lazy(() => import("./pages/DashboardAnalytics"));
const DashboardWallet = lazy(() => import("./pages/DashboardWallet"));
const DashboardSubscription = lazy(() => import("./pages/DashboardSubscription"));
const DashboardAffiliate = lazy(() => import("./pages/DashboardAffiliate"));
const DashboardApiPage = lazy(() => import("./pages/DashboardApiPage"));
const DashboardSettingsPage = lazy(() => import("./pages/DashboardSettingsPage"));
const Services = lazy(() => import("./pages/Services"));
const Pricing = lazy(() => import("./pages/Pricing"));
const ApiDocs = lazy(() => import("./pages/ApiDocs"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const HelpFaq = lazy(() => import("./pages/HelpFaq"));
const Auth = lazy(() => import("./pages/Auth"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsConditions = lazy(() => import("./pages/TermsConditions"));
const AdminOverview = lazy(() => import("./pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminOrders = lazy(() => import("./pages/admin/AdminOrders"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings"));
const AdminServices = lazy(() => import("./pages/admin/AdminServices"));
const AdminPricing = lazy(() => import("./pages/admin/AdminPricing"));
const AdminProviders = lazy(() => import("./pages/admin/AdminProviders"));
const AdminServiceMappings = lazy(() => import("./pages/admin/AdminServiceMappings"));
const AdminApiDashboard = lazy(() => import("./pages/admin/AdminApiDashboard"));
const AdminMarkup = lazy(() => import("./pages/admin/AdminMarkup"));
const AdminAudit = lazy(() => import("./pages/admin/AdminAudit"));
const AdminSupport = lazy(() => import("./pages/admin/AdminSupport"));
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
              <Suspense fallback={
                <div className="min-h-screen bg-background flex items-center justify-center" role="status" aria-label="Loading page">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              }>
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
              </Suspense>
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
