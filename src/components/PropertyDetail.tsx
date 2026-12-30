import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
} from 'lucide-react';
import type { PublicProperty } from '../types';
import { buildPropertyWhatsAppUrl, formatInrPrice, formatSqft } from '../utils/format';
import { PropertyImage } from './PropertyImage';

interface PropertyDetailProps {
  property: PublicProperty;
  isLiked: boolean;
  whatsappDigits: string;
  onBack: () => void;
  onToggleLike: (id: string) => void;
}

export function PropertyDetail({
  property,
  isLiked,
  whatsappDigits,
  onBack,
  onToggleLike,
}: PropertyDetailProps) {
  const images = property.images.length > 0 ? property.images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [property.id]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onBack();
      if (e.key === 'ArrowRight' && images.length > 1) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [images.length, onBack]);

  const priceLabel = formatInrPrice(property.priceInr, property.listingType);
  const whatsappUrl = buildPropertyWhatsAppUrl(whatsappDigits, property);

  async function handleShare() {
    const shareText = `${property.title} — ${property.bhk} BHK in ${property.locality}, ${property.city} (${priceLabel})`;
    try {
      if (navigator.share) {
        await navigator.share({ title: property.title, text: shareText, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(`${shareText} · ${window.location.href}`);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // User cancelled share sheet
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#123526] transition-colors hover:text-[#8A641F]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          Back to Listings
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#DCD3BE] bg-white px-3.5 py-2 text-xs font-semibold text-[#14221C] transition-colors hover:bg-[#F2ECE0]"
          >
            <Share2 className="h-3.5 w-3.5" strokeWidth={1.8} />
            {copied ? 'Link copied' : 'Share'}
          </button>
          <button
            type="button"
            onClick={() => onToggleLike(property.id)}
            aria-pressed={isLiked}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#DCD3BE] bg-white px-3.5 py-2 text-xs font-semibold text-[#14221C] transition-colors hover:bg-[#F2ECE0]"
          >
            <Heart
              className={`h-4 w-4 ${isLiked ? 'fill-[#9E2A2B] text-[#9E2A2B]' : 'text-[#14221C]'}`}
              strokeWidth={1.8}
            />
            {isLiked ? 'Saved' : 'Save'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Photo Gallery */}
        <div className="lg:col-span-7">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-[#E5DEC9] bg-[#123526]">
            <PropertyImage
              src={images[activeIndex]}
              alt={`${property.title} — photo ${activeIndex + 1} of ${images.length}`}
              priority
              className="h-full w-full object-cover"
            />

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev - 1 + images.length) % images.length)}
                  aria-label="Previous photo"
                  className="absolute top-1/2 left-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#123526] shadow-sm transition-colors hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                  aria-label="Next photo"
                  className="absolute top-1/2 right-3 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#123526] shadow-sm transition-colors hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <span className="absolute right-3 bottom-3 rounded-md bg-black/65 px-2.5 py-1 text-xs font-medium text-white tabular-nums">
                  {activeIndex + 1} / {images.length}
                </span>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  className={`relative h-16 w-22 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                    i === activeIndex ? 'border-[#123526]' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  aria-label={`View photo ${i + 1}`}
                >
                  <PropertyImage src={img} alt={`${property.title} thumbnail ${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Summary Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#E5DEC9] bg-white p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#8A641F]">
              <span>{property.listingType === 'sale' ? 'For Sale' : 'For Rent'}</span>
              <span aria-hidden="true" className="text-[#C7BFA9]">·</span>
              <span className={property.status === 'Available' ? 'text-[#1D6F47]' : 'text-[#8C3B2B]'}>
                {property.status}
              </span>
              <span aria-hidden="true" className="text-[#C7BFA9]">·</span>
              <span className="text-[#4B5852] tabular-nums">ID: {property.id}</span>
              {property.isSample && (
                <>
                  <span aria-hidden="true" className="text-[#C7BFA9]">·</span>
                  <span>Sample listing</span>
                </>
              )}
            </div>

            <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-[#123526]">
              {property.title}
            </h1>

            <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[#4B5852]">
              <MapPin className="h-4 w-4 shrink-0 text-[#8A641F]" strokeWidth={1.8} />
              <span>
                {property.locality}, {property.city}
              </span>
            </p>

            <p className="mt-5 font-serif text-3xl font-semibold text-[#123526] tabular-nums">
              {priceLabel}
            </p>

            {/* Key details grid */}
            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-[#EEE8D9] py-5 text-sm">
              <div>
                <dt className="text-xs font-medium text-[#64706A]">Configuration</dt>
                <dd className="mt-0.5 font-semibold text-[#14221C] tabular-nums">{property.bhk} BHK</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64706A]">Built-up Area</dt>
                <dd className="mt-0.5 font-semibold text-[#14221C] tabular-nums">{formatSqft(property.areaSqft)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64706A]">Furnishing</dt>
                <dd className="mt-0.5 font-semibold text-[#14221C]">{property.furnishing}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#64706A]">Interest</dt>
                <dd className="mt-0.5 font-semibold text-[#14221C] tabular-nums">
                  {property.likesCount} {property.likesCount === 1 ? 'save' : 'saves'}
                </dd>
              </div>
            </dl>

            {/* Privacy assurance note explicitly requested by user */}
            <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-[#FAF7F0] p-3.5 text-sm text-[#394842]">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#8A641F]" strokeWidth={1.8} />
              <p className="font-medium">Exact address shared on enquiry</p>
            </div>

            <div className="mt-6">
              <h2 className="font-sans text-sm font-semibold text-[#14221C]">About this home</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5852]">
                {property.description || 'Contact Ghar Shodh Real Estate for floor plans, society details, and private visit timings.'}
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D6F47] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#165938]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2} />
                Enquire on WhatsApp
              </a>
              <p className="text-center text-xs text-[#64706A]">
                Direct response with exact location, video tour &amp; visit slot.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
