import { Clock, Home, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import type { SiteConfig } from '../types';
import { buildGeneralWhatsAppUrl, isSafeHref } from '../utils/format';

interface ContactFooterProps {
  siteConfig: SiteConfig;
  onOpenAdmin: () => void;
  onNavigateSection: (sectionId: string) => void;
}

export function ContactFooter({
  siteConfig,
  onOpenAdmin,
  onNavigateSection,
}: ContactFooterProps) {
  const whatsappUrl = buildGeneralWhatsAppUrl(siteConfig.whatsappDigits);
  const socialLinks = [
    { label: 'Instagram', url: siteConfig.instagramUrl },
    { label: 'Facebook', url: siteConfig.facebookUrl },
    { label: 'LinkedIn', url: siteConfig.linkedinUrl },
  ].filter((link) => isSafeHref(link.url));

  return (
    <footer id="contact" className="border-t border-[#E5DEC9] bg-[#123526] text-[#FAF7F0]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Brand & Direct WhatsApp */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 font-serif text-2xl font-semibold text-white">
              <Home className="h-5 w-5 text-[#D8B268]" strokeWidth={2} />
              <span>Ghar Shodh Real Estate</span>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#FAF7F0]/80">
              Speak directly with our advisor for private viewings, exact property addresses, pricing guidance, and shortlisted homes tailored to your family.
            </p>
            <div className="mt-6">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B88A3B] px-5 py-2.5 text-sm font-semibold text-[#0C261B] transition-colors hover:bg-[#C99B4A]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2.1} />
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Contact Details */}
          <div className="lg:col-span-4">
            <h2 className="font-serif text-lg font-medium text-white">Contact &amp; Office</h2>
            <dl className="mt-4 space-y-3 text-sm text-[#FAF7F0]/85">
              <div>
                <dt className="sr-only">Advisor</dt>
                <dd className="font-semibold text-white">{siteConfig.ownerName}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B268]" strokeWidth={1.8} />
                <dd>
                  <a
                    href={`tel:${siteConfig.phone.replace(/[^\d+]/g, '')}`}
                    className="hover:text-white tabular-nums"
                  >
                    {siteConfig.phone}
                  </a>
                </dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B268]" strokeWidth={1.8} />
                <dd>
                  <a href={`mailto:${siteConfig.email}`} className="break-all hover:text-white">
                    {siteConfig.email}
                  </a>
                </dd>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B268]" strokeWidth={1.8} />
                <dd>{siteConfig.officeAddress}</dd>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B268]" strokeWidth={1.8} />
                <dd>{siteConfig.workingHours}</dd>
              </div>
            </dl>
          </div>

          {/* Navigation & Socials */}
          <div className="lg:col-span-3">
            <h2 className="font-serif text-lg font-medium text-white">Explore</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-[#FAF7F0]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('top')}
                  className="hover:text-white"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('properties')}
                  className="hover:text-white"
                >
                  Browse Properties
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection('about')}
                  className="hover:text-white"
                >
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenAdmin} className="hover:text-white">
                  Admin Login
                </button>
              </li>
            </ul>

            {socialLinks.length > 0 && (
              <div className="mt-6">
                <h3 className="font-sans text-xs font-semibold tracking-wider text-[#D8B268] uppercase">
                  Connect
                </h3>
                <div className="mt-2.5 flex flex-wrap gap-4 text-sm text-[#FAF7F0]/85">
                  {socialLinks.map((social) => (
                    <a
                      key={social.label}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline decoration-white/25 underline-offset-4 hover:text-white hover:decoration-[#D8B268]"
                    >
                      {social.label}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#FAF7F0]/65 sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} Ghar Shodh Real Estate. All rights reserved.</p>
          <p>Exact property addresses are kept private and shared only upon direct enquiry.</p>
        </div>
      </div>
    </footer>
  );
}
