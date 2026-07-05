import { Phone } from "lucide-react";
import SocialBoostPlaceholder from "./SocialBoostPlaceholder";

export default function SocialBoostVirtualNumbers() {
  return (
    <SocialBoostPlaceholder
      title="Virtual Numbers"
      subtitle="Rent a per-app virtual phone number and receive SMS instantly."
      description="Choose a service (WhatsApp, Telegram, Google, and more) and country to receive an SMS verification on a temporary virtual number."
      status="coming-soon"
      icon={<Phone className="w-5 h-5" />}
      providerNote="Powered by TMPTel. Provider is connected and awaiting checkout activation."
      features={[
        "150+ services supported",
        "Instant SMS delivery",
        "Auto-refund if no SMS is received",
        "Pay from your ViralPeak wallet",
      ]}
    />
  );
}
