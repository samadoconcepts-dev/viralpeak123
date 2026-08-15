import Seo from "@/components/Seo";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import StatsBar from "@/components/StatsBar";
import FeaturesSection from "@/components/FeaturesSection";
import ServicesSection from "@/components/ServicesSection";
import ResultsSection from "@/components/ResultsSection";
import CTASection from "@/components/CTASection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Seo title={"ViralPeak | Social Media Growth & SMM Panel"} description={"Grow on Instagram, TikTok, YouTube and more with fast, safe SMM services, virtual numbers, eSIMs and temporary email. Fund your wallet in Naira or crypto."} path="/" />
      <Navbar />
      <HeroSection />
      <StatsBar />
      <FeaturesSection />
      <ServicesSection />
      <ResultsSection />
      <CTASection />
      <Footer />
    </div>
  );
};

export default Index;
