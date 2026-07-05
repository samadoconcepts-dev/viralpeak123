import { KeyRound } from "lucide-react";
import SocialBoostPlaceholder from "./SocialBoostPlaceholder";

export default function SocialBoostOtpNumbers() {
  return (
    <SocialBoostPlaceholder
      title="OTP Numbers"
      subtitle="One-tap OTP verification numbers for signup and 2FA flows."
      description="Receive one-time passwords on disposable numbers for quick verifications. Currently pending a dedicated OTP provider."
      status="coming-soon"
      icon={<KeyRound className="w-5 h-5" />}
      providerNote="No OTP provider connected yet. This feature will unlock once a compatible OTP provider is integrated."
      features={[
        "One-time code delivery",
        "Multi-country coverage",
        "Instant results",
        "Wallet-based pricing",
      ]}
    />
  );
}
