import { useLocation } from "react-router-dom";
import Seo from "@/components/Seo";

type Meta = { title: string; description: string; noIndex?: boolean };

// Per-route metadata for app routes that don't render their own <Seo>.
const ROUTE_META: Record<string, Meta> = {
  "/auth": {
    title: "Sign In or Create Account | ViralPeak",
    description: "Log in to your ViralPeak account or create one in seconds to order social media growth services and manage your wallet.",
  },
  "/reset-password": {
    title: "Reset Your Password | ViralPeak",
    description: "Set a new password for your ViralPeak account securely.",
    noIndex: true,
  },
  "/dashboard": {
    title: "Dashboard Overview | ViralPeak",
    description: "See your ViralPeak account at a glance: wallet balance, active orders, spending and recent activity.",
    noIndex: true,
  },
  "/dashboard/orders": {
    title: "Order History | ViralPeak",
    description: "Place new orders and track the status, progress and delivery of every ViralPeak order you have made.",
    noIndex: true,
  },
  "/dashboard/services": {
    title: "Social Media Services | ViralPeak",
    description: "Browse every social media growth service available on your ViralPeak account by platform and category.",
    noIndex: true,
  },
  "/dashboard/social-boost/virtual-numbers": {
    title: "Virtual Numbers | ViralPeak",
    description: "Rent long-term virtual phone numbers, receive SMS in real time and manage renewals from your ViralPeak wallet.",
    noIndex: true,
  },
  "/dashboard/social-boost/long-term-numbers": {
    title: "Virtual Numbers Rental | ViralPeak",
    description: "Rent virtual numbers by country and service, view live pricing in naira and read incoming messages instantly.",
    noIndex: true,
  },
  "/dashboard/social-boost/otp-numbers": {
    title: "OTP Numbers | ViralPeak",
    description: "Buy one-time OTP numbers for account verification and receive your confirmation code within seconds.",
    noIndex: true,
  },
  "/dashboard/social-boost/esim": {
    title: "eSIM Marketplace | ViralPeak",
    description: "Compare and buy travel eSIM data plans by country or region and get your QR code delivered instantly.",
    noIndex: true,
  },
  "/dashboard/social-boost/temp-email": {
    title: "Temporary Email | ViralPeak",
    description: "Generate disposable email inboxes for sign-ups and read verification messages without exposing your real address.",
    noIndex: true,
  },
  "/dashboard/analytics": {
    title: "Account Analytics | ViralPeak",
    description: "Track your order volume, spending trends and service performance over time inside your ViralPeak account.",
    noIndex: true,
  },
  "/dashboard/wallet": {
    title: "Wallet & Deposits | ViralPeak",
    description: "Fund your ViralPeak wallet by card, bank transfer or crypto and review every deposit and debit.",
    noIndex: true,
  },
  "/dashboard/affiliate": {
    title: "Affiliate Program | ViralPeak",
    description: "Share your referral link, track sign-ups and withdraw the commission you earn from ViralPeak referrals.",
    noIndex: true,
  },
  "/dashboard/api": {
    title: "API Keys | ViralPeak",
    description: "Create and manage the API keys your app uses to place and track ViralPeak orders programmatically.",
    noIndex: true,
  },
  "/dashboard/settings": {
    title: "Account Settings | ViralPeak",
    description: "Update your ViralPeak profile, password, notification preferences and security options.",
    noIndex: true,
  },
  "/profile": {
    title: "Your Profile | ViralPeak",
    description: "Manage your ViralPeak username, contact details and account information.",
    noIndex: true,
  },
};

const ADMIN_META: Meta = {
  title: "Admin Console | ViralPeak",
  description: "Internal ViralPeak administration console.",
  noIndex: true,
};

const RouteSeo = () => {
  const { pathname } = useLocation();
  const meta = pathname.startsWith("/admin") ? ADMIN_META : ROUTE_META[pathname];
  if (!meta) return null;
  return (
    <Seo
      title={meta.title}
      description={meta.description}
      path={pathname}
      noIndex={meta.noIndex}
    />
  );
};

export default RouteSeo;
