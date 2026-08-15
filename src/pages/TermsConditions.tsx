import PageHeader from "@/components/PageHeader";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";

export default function TermsConditions() {
  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Terms & Conditions | ViralPeak"} description={"The terms that govern your use of ViralPeak, including orders, payments, refunds, acceptable use and account responsibilities."} path="/terms" />
      <PageHeader title="Terms & Conditions" />
      <main className="container mx-auto px-4 py-16 max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Terms & Conditions</h1>
        <p className="text-muted-foreground mb-8">Last updated: March 28, 2026</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">1. Acceptance of Terms</h2>
            <p className="text-muted-foreground">By accessing or using ViralPeak ("the Platform"), you agree to be bound by these Terms & Conditions. If you do not agree, please do not use the Platform.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">2. Account Registration</h2>
            <p className="text-muted-foreground">You must provide accurate and complete information when creating an account. You are responsible for maintaining the security of your account credentials. You must be at least 18 years old to use our services.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">3. Services</h2>
            <p className="text-muted-foreground">ViralPeak provides social media marketing services including but not limited to followers, likes, views, and engagement services. Delivery times and results may vary based on the specific service ordered.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">4. Payments & Refunds</h2>
            <p className="text-muted-foreground">All payments are processed securely through our payment partners. Wallet deposits are non-refundable once credited. Refunds for failed or undelivered orders will be credited back to your ViralPeak wallet. Minimum deposit amount is ₦100.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">5. Prohibited Activities</h2>
            <p className="text-muted-foreground">Users may not: abuse the referral system through self-referrals or fraudulent accounts; attempt to exploit or manipulate our services; use the API for unauthorized purposes; violate any applicable laws or third-party rights.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">6. Referral Program</h2>
            <p className="text-muted-foreground">Our referral program offers a 10% commission on referred users' completed orders. Self-referrals are prohibited. Commission is credited to your wallet after the referred user's order is completed. We reserve the right to void commissions earned through fraudulent activity.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">7. Withdrawals</h2>
            <p className="text-muted-foreground">Withdrawal requests require a minimum balance of ₦16,000. All withdrawals are subject to admin review and approval. Bank transfer is the supported withdrawal method. Processing time is typically 1-3 business days.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">8. Limitation of Liability</h2>
            <p className="text-muted-foreground">ViralPeak is not responsible for any actions taken by social media platforms regarding your account. We do not guarantee permanent results as social platforms may adjust counts. Our liability is limited to the amount paid for the specific service in question.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">9. Service Modifications</h2>
            <p className="text-muted-foreground">We reserve the right to modify, suspend, or discontinue any service at any time. Pricing may be updated without prior notice. Active orders will be fulfilled at the price agreed upon at the time of purchase.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">10. Contact</h2>
            <p className="text-muted-foreground">For questions about these Terms, contact us at support@viralpeak.org or through our <a href="/contact" className="text-primary hover:underline">Contact page</a>.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
