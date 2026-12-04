import { useState } from "react";
import { X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import whatsappLogo from "@/assets/whatsapp.svg";

const WHATSAPP_NUMBER = "2250574435616";

const QUICK_MESSAGES = [
  "I need help placing an order",
  "I have a payment/deposit issue",
  "My order is not delivering",
  "I want to ask about pricing",
];

const WhatsAppChat = () => {
  const [open, setOpen] = useState(false);

  const send = (text: string) => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setOpen(false);
  };

  return (
    <div className="fixed bottom-4 right-4 z-[9999] flex flex-col items-end gap-3 print:hidden">
      {open && (
        <div className="w-[min(20rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card shadow-elevated overflow-hidden animate-in fade-in slide-in-from-bottom-2">
          <div className="flex items-center justify-between gap-2 bg-[#25D366] px-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white leading-tight">ViralPeak Support</p>
              <p className="text-[11px] text-white/80 leading-tight">Typically replies in a few minutes</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="text-white/90 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-2">
            <p className="text-xs text-muted-foreground">
              Hi there. Pick a topic and we will continue on WhatsApp.
            </p>
            {QUICK_MESSAGES.map((m) => (
              <button
                key={m}
                onClick={() => send(m)}
                className="w-full text-left text-xs rounded-lg border border-border bg-muted/40 px-3 py-2 text-foreground hover:border-primary/40 hover:text-primary transition-colors"
              >
                {m}
              </button>
            ))}
            <Button onClick={() => send("Hello ViralPeak, I need help.")} className="w-full gap-2 mt-1">
              <Send className="w-3.5 h-3.5" /> Start chat
            </Button>
          </div>
        </div>
      )}

      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Open WhatsApp live chat"
        className={`w-14 h-14 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-transform ${
          open ? "bg-[#25D366] shadow-elevated" : "bg-transparent"
        }`}
      >
        {open ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <img src={whatsappLogo} alt="" aria-hidden="true" className="h-14 w-14 object-contain" />
        )}
      </button>
    </div>
  );
};

export default WhatsAppChat;
