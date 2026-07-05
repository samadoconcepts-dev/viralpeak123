import { Globe } from "lucide-react";
import SocialBoostPlaceholder from "./SocialBoostPlaceholder";

export default function SocialBoostEsim() {
  return (
    <SocialBoostPlaceholder
      title="eSIM Marketplace"
      subtitle="Prepaid travel eSIMs in 150+ countries. Activate in minutes."
      description="Browse travel and regional eSIM data plans. Install directly to your device using a QR code and stay connected abroad without swapping SIMs."
      status="coming-soon"
      icon={<Globe className="w-5 h-5" />}
      providerNote="Powered by TMPTel. Provider supports eSIM. Checkout activation coming shortly."
      features={[
        "150+ countries",
        "Data-only plans",
        "Instant QR activation",
        "Top-up any time",
      ]}
    />
  );
}
