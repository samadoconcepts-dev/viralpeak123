import { CalendarClock } from "lucide-react";
import SocialBoostPlaceholder from "./SocialBoostPlaceholder";

export default function SocialBoostLongTermNumbers() {
  return (
    <SocialBoostPlaceholder
      title="Long-Term Numbers"
      subtitle="Dedicated virtual numbers you can rent for days, weeks, or months."
      description="Keep a private virtual number for extended verifications, personal use, or business testing. Renewable rentals with unlimited SMS reception on selected plans."
      status="coming-soon"
      icon={<CalendarClock className="w-5 h-5" />}
      providerNote="Powered by TMPTel. Provider is connected and awaiting checkout activation."
      features={[
        "Weekly and monthly rentals",
        "Multiple countries available",
        "Renewable at any time",
        "Private dashboard access",
      ]}
    />
  );
}
