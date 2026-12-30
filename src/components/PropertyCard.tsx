import { Heart, MapPin, MessageCircle } from 'lucide-react';
import type { PublicProperty } from '../types';
import { buildPropertyWhatsAppUrl, formatInrPrice, formatSqft } from '../utils/format';
import { PropertyImage } from './PropertyImage';

interface PropertyCardProps {
  property: PublicProperty;
  isLiked: boolean;
  whatsappDigits: string;
  onToggleLike: (id: string) => void;
  onSelect: (property: PublicProperty) => void;
}

export function PropertyCard({
  property,
  isLiked,
  whatsappDigits,
  onToggleLike,
  onSelect,
}: PropertyCardProps) {
  const whatsappUrl = buildPropertyWhatsAppUrl(whatsappDigits, property);
  const priceLabel = formatInrPrice(property.priceInr, property.listingType);
  const isUnavailable = property.status !== 'Available';

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5DEC9] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C9BA98]">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#123526]">
        <button
          type="button"
          onClick={() => onSelect(property)}
          className="block h-full w-full text-left"
          aria-label={`View details for ${property.title}`}
        >
          <PropertyImage
            src={property.images[0]}
            alt={`${property.title} in ${property.locality}, ${property.city}`}
            className={`h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
              isUnavailable ? 'opacity-75 grayscale-[25%]' : ''
            }`}
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/45 via-black/15 to-transparent" />
        </button>

        {/* Clean top-left tag for listing type + status */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 text-xs font-semibold tracking-wide text-white drop-shadow-sm">
          <span>{property.listingType === 'sale' ? 'For Sale' : 'For Rent'}</span>
          {property.status !== 'Available' && (
            <>
              <span aria-hidden="true" className="opacity-75">·</span>
              <span className="text-[#F3D8A0]">{property.status}</span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleLike(property.id);
          }}
          aria-label={isLiked ? `Remove ${property.title} from saved homes` : `Save ${property.title}`}
          aria-pressed={isLiked}
          className="absolute top-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-[#14221C] shadow-sm transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          <Heart
            className={`h-[18px] w-[18px] transition-colors ${
              isLiked ? 'fill-[#9E2A2B] text-[#9E2A2B]' : 'text-[#14221C]'
            }`}
            strokeWidth={1.8}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-serif text-[22px] font-semibold tracking-tight text-[#123526] tabular-nums">
            {priceLabel}
          </p>
          {property.isSample && (
            <span className="shrink-0 text-xs font-medium text-[#8A641F]">Sample</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onSelect(property)}
          className="mt-1.5 text-left"
        >
          <h3 className="text-base font-semibold leading-snug text-[#14221C] transition-colors group-hover:text-[#123526]">
            {property.title}
          </h3>
        </button>

        <p className="mt-1 flex items-center gap-1.5 text-sm text-[#4B5852]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#8A641F]" strokeWidth={1.8} />
          <span className="truncate">
            {property.locality}, {property.city}
          </span>
        </p>

        {/* Clean unboxed metadata row */}
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#EEE8D9] pt-3 text-xs font-medium text-[#4B5852] tabular-nums">
          <span>{property.bhk} BHK</span>
          <span aria-hidden="true" className="text-[#C7BFA9]">·</span>
          <span>{formatSqft(property.areaSqft)}</span>
          <span aria-hidden="true" className="text-[#C7BFA9]">·</span>
          <span>{property.furnishing}</span>
        </div>

        <div className="mt-4 flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onSelect(property)}
            className="min-h-[42px] flex-1 rounded-lg border border-[#123526]/20 bg-[#FAF7F0] px-3 py-2 text-xs font-semibold text-[#123526] transition-colors hover:border-[#123526] hover:bg-[#F2ECE0] whitespace-nowrap"
          >
            View Details
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#1D6F47] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#165938] whitespace-nowrap shrink-0"
            aria-label={`Enquire on WhatsApp about ${property.title}`}
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} />
            WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}
