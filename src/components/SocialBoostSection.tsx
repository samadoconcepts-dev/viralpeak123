import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Phone, KeyRound, Globe, Mail, ArrowRight } from "lucide-react";

export const socialBoostFeatures = [
  {
    icon: Phone,
    name: "Virtual Numbers",
    desc: "Rent a dedicated number for hours, days or months",
    items: ["Any country", "SMS history", "Renewable"],
    url: "/dashboard/social-boost/long-term-numbers",
    bg: "bg-[#0ea5e9]",
  },
  {
    icon: KeyRound,
    name: "OTP Numbers",
    desc: "One-time numbers for instant verification codes",
    items: ["Instant", "Pay per use", "1000+ sites"],
    url: "/dashboard/social-boost/otp-numbers",
    bg: "bg-[#8b5cf6]",
  },
  {
    icon: Globe,
    name: "eSIM Marketplace",
    desc: "Global data plans delivered as an activation QR code",
    items: ["190+ countries", "Instant QR", "Regional plans"],
    url: "/dashboard/social-boost/esim",
    bg: "bg-[#10b981]",
  },
  {
    icon: Mail,
    name: "Temporary Email",
    desc: "Disposable inboxes for sign-ups and verifications",
    items: ["Live inbox", "Multiple domains", "No spam"],
    url: "/dashboard/social-boost/temp-email",
    bg: "bg-[#f59e0b]",
  },
];

interface Props {
  compact?: boolean;
  className?: string;
}

const SocialBoostSection = ({ compact = false, className = "" }: Props) => {
  if (compact) {
    return (
      <div className={`flex gap-2 overflow-x-auto pb-1 scrollbar-none [-webkit-overflow-scrolling:touch] ${className}`}>
        {socialBoostFeatures.map((f) => (
          <Link
            key={f.name}
            to={f.url}
            className="shrink-0 inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary transition-colors"
          >
            <span className={`w-6 h-6 rounded-md ${f.bg} flex items-center justify-center`}>
              <f.icon className="w-3.5 h-3.5 text-white" />
            </span>
            {f.name}
          </Link>
        ))}
      </div>
    );
  }

  return (
    <section id="social-boost" className={`py-14 sm:py-16 ${className}`}>
      <div className="container mx-auto px-4">
        <div className="text-center mb-8 sm:mb-10">
          <span className="inline-block text-xs font-semibold text-primary uppercase tracking-[0.2em] mb-3">Social Boost</span>
          <h2 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            More Than <span className="text-gradient-primary">Social Growth</span>
          </h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
            Virtual numbers, OTP verification, global eSIMs and disposable email, all paid from your ViralPeak Wallet.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {socialBoostFeatures.map((f, i) => (
            <motion.div
              key={f.name}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06 }}
            >
              <Link
                to={f.url}
                className="block h-full rounded-xl border border-border bg-card p-5 hover:border-primary/25 hover:-translate-y-1 hover:shadow-elevated transition-all duration-300 group"
              >
                <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-3 shadow-sm group-hover:scale-110 transition-transform`}>
                  <f.icon className="w-5 h-5 text-white" />
                </div>
                <h3 className="font-heading font-semibold text-base text-foreground mb-1 group-hover:text-primary transition-colors">{f.name}</h3>
                <p className="text-sm text-muted-foreground mb-3">{f.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {f.items.map((item) => (
                    <span key={item} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium border border-border">
                      {item}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1 mt-3 text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                  Open <ArrowRight className="w-3 h-3" />
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SocialBoostSection;
