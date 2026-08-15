import PageHeader from "@/components/PageHeader";
import Footer from "@/components/Footer";
import Seo from "@/components/Seo";

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Privacy Policy | ViralPeak"} description={"How ViralPeak collects, uses, stores and protects your personal data, and the choices you have over your information."} path="/privacy" />
      <PageHeader title="Privacy Policy" />
      <main className="container mx-auto px-4 py-16 max-w-3xl">
        <h1 className="font-heading text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
        <p className="text-muted-foreground mb-8">Last updated: March 28, 2026</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">1. Information We Collect</h2>
            <p className="text-muted-foreground">We collect information you provide directly when creating an account, including your name, email address, and payment information. We also automatically collect usage data such as IP addresses, browser type, and pages visited.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">2. How We Use Your Information</h2>
            <p className="text-muted-foreground">We use your information to provide and improve our services, process transactions, send service notifications, and respond to your inquiries. We do not sell your personal data to third parties.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">3. Data Security</h2>
            <p className="text-muted-foreground">We implement industry-standard security measures including encryption, secure servers, and regular security audits to protect your data. All financial transactions are processed through secure, encrypted channels.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">4. Cookies</h2>
            <p className="text-muted-foreground">We use cookies and similar tracking technologies to enhance your experience, analyze usage, and deliver personalized content. You can control cookie preferences through your browser settings.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">5. Third-Party Services</h2>
            <p className="text-muted-foreground">We may use third-party services for payment processing, analytics, and customer support. These providers have their own privacy policies and we encourage you to review them.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">6. Your Rights</h2>
            <p className="text-muted-foreground">You have the right to access, correct, or delete your personal data. You may also request data portability or restrict processing. Contact us at support@viralpeak.org to exercise these rights.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">7. Data Retention</h2>
            <p className="text-muted-foreground">We retain your personal data for as long as your account is active or as needed to provide services. Transaction records are kept for legal and accounting purposes as required by applicable law.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">8. Changes to This Policy</h2>
            <p className="text-muted-foreground">We may update this Privacy Policy periodically. We will notify you of any material changes by posting the new policy on this page and updating the "Last updated" date.</p>
          </section>

          <section>
            <h2 className="font-heading text-xl font-semibold text-foreground mb-3">9. Contact Us</h2>
            <p className="text-muted-foreground">If you have questions about this Privacy Policy, please contact us at support@viralpeak.org or through our <a href="/contact" className="text-primary hover:underline">Contact page</a>.</p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
