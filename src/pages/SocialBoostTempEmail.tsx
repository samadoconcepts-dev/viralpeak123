import { Mail } from "lucide-react";
import SocialBoostPlaceholder from "./SocialBoostPlaceholder";

export default function SocialBoostTempEmail() {
  return (
    <SocialBoostPlaceholder
      title="Temporary Email"
      subtitle="Disposable inboxes for quick signups and one-time verifications."
      description="Generate a temporary email address, receive incoming messages, and dispose of it when you're done."
      status="coming-soon"
      icon={<Mail className="w-5 h-5" />}
      providerNote="No temporary email provider connected yet. This feature will unlock once a compatible provider is integrated."
      features={[
        "Instant inbox creation",
        "Message forwarding",
        "Auto-expiring addresses",
        "Private and secure",
      ]}
    />
  );
}
