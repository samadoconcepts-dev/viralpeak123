import Seo from "@/components/Seo";
import { useState } from "react";
import { motion } from "framer-motion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import Footer from "@/components/Footer";
import PageHeader from "@/components/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, MessageCircle, Clock, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const contactMethods = [
  { icon: Mail, title: "Email", value: "support@viralpeak.org", desc: "Send us a message any time" },
  { icon: MessageCircle, title: "WhatsApp", value: "Chat with our team", desc: "Use the chat button on any page" },
  { icon: Clock, title: "Response Time", value: "Within 24 hours", desc: "Usually much sooner" },
];

const Contact = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    const { data, error } = await supabase.functions.invoke("support-ticket", {
      body: { name, email, subject, message },
    });
    setSending(false);
    const errMsg = (data as { error?: string } | null)?.error;
    if (error || errMsg) {
      toast({
        title: "Could not send message",
        description: errMsg || error?.message || "Please try again in a moment.",
        variant: "destructive",
      });
      return;
    }
    const reference = (data as { reference?: string } | null)?.reference;
    toast({
      title: "Message received",
      description: reference
        ? `Your reference is ${reference}. Our team will reply to ${email}.`
        : `Our team will reply to ${email}.`,
    });
    setName(""); setEmail(""); setSubject(""); setMessage("");
  };

  return (
    <div className="min-h-screen bg-background">
      <Seo title={"Contact ViralPeak Support | Get Help"} description={"Reach the ViralPeak team for support, billing questions or partnership enquiries. Email and WhatsApp support with replies within 24 hours."} path="/contact" />
      <PageHeader title="Contact" />

      <main className="container mx-auto px-4 py-12 max-w-4xl">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-foreground tracking-tight mb-3">
            Get in <span className="text-gradient-primary">Touch</span>
          </h1>
          <p className="text-sm text-muted-foreground max-w-md leading-relaxed">
            Have a question, issue, or partnership inquiry? We're here to help.
          </p>
        </motion.div>

        {/* Contact methods */}
        <div className="grid sm:grid-cols-3 gap-4 mb-10">
          {contactMethods.map((m, i) => (
            <motion.div key={m.title} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05 }}>
              <Card className="shadow-professional border-border/60 h-full">
                <CardContent className="p-5">
                  <div className="w-9 h-9 rounded-lg bg-accent flex items-center justify-center mb-3">
                    <m.icon className="w-4 h-4 text-primary" />
                  </div>
                  <p className="font-heading font-semibold text-sm text-foreground mb-0.5">{m.title}</p>
                  <p className="text-sm text-primary font-medium">{m.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{m.desc}</p>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Contact form */}
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="shadow-professional border-border/60">
            <CardContent className="p-6">
              <h2 className="font-heading font-semibold text-base text-foreground mb-5">Send us a message</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Name</label>
                    <Input placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className="h-10" required />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Email</label>
                    <Input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" required />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Subject</label>
                  <Input placeholder="How can we help?" value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10" required />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground mb-1.5 block uppercase tracking-wide">Message</label>
                  <Textarea placeholder="Describe your question or issue..." value={message} onChange={(e) => setMessage(e.target.value)} rows={5} required />
                </div>
                <Button type="submit" disabled={sending} className="gap-2 rounded-lg font-semibold h-10">
                  <Send className="w-4 h-4" /> {sending ? "Sending..." : "Send Message"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      </main>
      <Footer />
    </div>
  );
};

export default Contact;
