import { MessageCircle } from 'lucide-react';
import { buildGeneralWhatsAppUrl } from '../utils/format';

interface FloatingWhatsAppProps {
  whatsappDigits: string;
}

export function FloatingWhatsApp({ whatsappDigits }: FloatingWhatsAppProps) {
  const url = buildGeneralWhatsAppUrl(whatsappDigits);
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Ghar Shodh Real Estate on WhatsApp"
      className="fixed right-4 bottom-5 z-40 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1D6F47] px-4 text-sm font-semibold text-white shadow-lg shadow-black/20 transition-transform duration-150 hover:scale-[1.03] hover:bg-[#165938] active:scale-[0.98] sm:right-6 sm:bottom-6"
    >
      <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2.1} />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
