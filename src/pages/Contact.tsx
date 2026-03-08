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

const contactMethods = [
  { icon: Mail, title: "Email", value: "support@buzzpanel.com", desc: "We respond within 2 hours" },
  { icon: MessageCircle, title: "Live Chat", value: "Available 24/7", desc: "Instant help from our team" },
  { icon: Clock, title: "Response Time", value: "Under 30 min", desc: "Average first response" },
];

const Contact = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast({ title: "Message sent!", description: "We'll get back to you shortly." });
    setName(""); setEmail(""); setSubject(""); setMessage("");
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-card/70 backdrop-blur-xl border-b border-border/50 sticky top-0 z-40">
        <div className="container mx-auto px-4 flex items-center justify-between h-14">
          <a href="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm font-medium">
            <ArrowLeft className="w-4 h-4" /> Home
          </a>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md gradient-primary flex items-center justify-center">
              <Zap className="w-3.5 h-3.5 text-primary-foreground" />
            </div>
            <span className="font-heading font-bold text-sm text-foreground tracking-tight">Contact</span>
          </div>
          <Button size="sm" className="rounded-lg shadow-professional" asChild>
            <a href="/dashboard">Dashboard</a>
          </Button>
        </div>
      </header>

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
                <Button type="submit" className="gap-2 rounded-lg font-semibold h-10">
                  <Send className="w-4 h-4" /> Send Message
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
