import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const CTASection = () => {
  return (
    <section className="py-20 bg-muted/50 dark:bg-background">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative rounded-2xl gradient-primary p-10 md:p-16 text-center overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.12),transparent_50%)]" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.06),transparent_50%)]" />
          <div className="relative z-10 max-w-lg mx-auto">
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-primary-foreground mb-3 tracking-tight">
              Ready to Grow Your Audience?
            </h2>
            <p className="text-primary-foreground/70 mb-6 text-base leading-relaxed">
              Join thousands of creators and brands who trust ViralPeak to amplify their social presence every day.
            </p>
            <Button size="lg" variant="secondary" className="gap-2 text-sm font-semibold rounded-lg shadow-elevated" asChild>
              <a href="/auth">Get Started Now <ArrowRight className="w-4 h-4" /></a>
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default CTASection;
