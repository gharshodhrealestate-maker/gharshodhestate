import { useState } from 'react';
import { MessageCircle, Search } from 'lucide-react';
import type { ListingType, PropertyFilters, PublicProperty } from '../types';
import { buildGeneralWhatsAppUrl, formatInrPrice } from '../utils/format';
import { PropertyImage } from './PropertyImage';

interface HeroSectionProps {
  featured: PublicProperty[];
  filters: PropertyFilters;
  whatsappDigits: string;
  onChangeFilters: (next: Partial<PropertyFilters>) => void;
  onSearchSubmit: () => void;
  onSelectProperty: (property: PublicProperty) => void;
}

export function HeroSection({
  featured,
  filters,
  whatsappDigits,
  onChangeFilters,
  onSearchSubmit,
  onSelectProperty,
}: HeroSectionProps) {
  const slides = featured.length > 0 ? featured.slice(0, 3) : [];
  const [activeSlide, setActiveSlide] = useState(0);
  const current = slides[activeSlide] || slides[0];

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSearchSubmit();
  }

  const tabs: Array<{ label: string; value: 'all' | ListingType }> = [
    { label: 'For Sale', value: 'sale' },
    { label: 'For Rent', value: 'rent' },
    { label: 'All Homes', value: 'all' },
  ];

  const budgetOptions =
    filters.listingType === 'rent'
      ? [
          { value: 'all', label: 'Any Budget' },
          { value: 'rent-low', label: 'Under ₹45,000 / mo' },
          { value: 'rent-mid', label: '₹45,000 – ₹80,000 / mo' },
          { value: 'rent-high', label: '₹80,000+ / mo' },
        ]
      : filters.listingType === 'sale'
        ? [
            { value: 'all', label: 'Any Budget' },
            { value: 'sale-low', label: 'Under ₹3 Cr' },
            { value: 'sale-mid', label: '₹3 Cr – ₹5.5 Cr' },
            { value: 'sale-high', label: '₹5.5 Cr+' },
          ]
        : [
            { value: 'all', label: 'Any Budget' },
            { value: 'rent-low', label: 'Rent: Under ₹45k' },
            { value: 'rent-mid', label: 'Rent: ₹45k – ₹80k' },
            { value: 'sale-low', label: 'Sale: Under ₹3 Cr' },
            { value: 'sale-mid', label: 'Sale: ₹3 Cr – ₹5.5 Cr' },
            { value: 'sale-high', label: 'Sale: ₹5.5 Cr+' },
          ];

  return (
    <section
      id="top"
      className="relative overflow-hidden bg-[#123526] text-[#FAF7F0]"
    >
      {/* Subtle tonal depth */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_25%,rgba(184,138,59,0.14),transparent_48%),linear-gradient(125deg,#123526_0%,#0E2B1E_100%)]" />

      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Headline + Search Bar + WhatsApp CTA */}
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-[0.14em] text-[#D8B268] uppercase">
              Mumbai &amp; Pune · Trusted Home Advisory
            </p>

            <h1 className="mt-4 max-w-xl font-serif text-[clamp(2.4rem,4.8vw,4.15rem)] font-medium leading-[1.08] tracking-tight text-white">
              Explore Curated Homes
            </h1>

            <p className="mt-4 max-w-lg text-base leading-relaxed text-[#FAF7F0]/80">
              Handpicked apartments, villas, and family bungalows presented with honest guidance and complete address privacy until you enquire.
            </p>

            {/* Segmented Buy / Rent / All Tabs above search bar (matching reference image) */}
            <div className="mt-8">
              <div
                className="inline-flex rounded-t-xl bg-[#0C261B]/80 p-1"
                role="tablist"
                aria-label="Property listing type"
              >
                {tabs.map((tab) => {
                  const active = filters.listingType === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() =>
                        onChangeFilters({
                          listingType: tab.value,
                          priceRange: 'all',
                        })
                      }
                      className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-white text-[#123526] shadow-sm'
                          : 'text-[#FAF7F0]/85 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleFormSubmit}
                className="grid grid-cols-1 gap-2 rounded-b-xl rounded-tr-xl bg-white p-2 text-[#14221C] shadow-xl shadow-black/15 sm:grid-cols-12 sm:items-center"
              >
                <div className="sm:col-span-5">
                  <label htmlFor="hero-location" className="sr-only">
                    Location or locality
                  </label>
                  <input
                    id="hero-location"
                    type="text"
                    value={filters.query}
                    onChange={(e) => onChangeFilters({ query: e.target.value })}
                    placeholder="Locality or city (e.g. Bandra, Pune)"
                    className="h-11 w-full rounded-lg bg-transparent px-3 text-sm text-[#14221C] placeholder:text-[#64706A] focus:bg-[#FAF7F0] focus:outline-none"
                  />
                </div>

                <div className="border-t border-[#EAE4D5] pt-2 sm:col-span-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                  <label htmlFor="hero-bhk" className="sr-only">
                    BHK
                  </label>
                  <select
                    id="hero-bhk"
                    value={filters.bhk}
                    onChange={(e) =>
                      onChangeFilters({ bhk: e.target.value as PropertyFilters['bhk'] })
                    }
                    className="h-11 w-full rounded-lg bg-transparent px-2 text-sm font-medium text-[#14221C] focus:bg-[#FAF7F0] focus:outline-none"
                  >
                    <option value="all">Any BHK</option>
                    <option value="1">1 BHK</option>
                    <option value="2">2 BHK</option>
                    <option value="3">3 BHK</option>
                    <option value="4+">4+ BHK</option>
                  </select>
                </div>

                <div className="border-t border-[#EAE4D5] pt-2 sm:col-span-3 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-2">
                  <label htmlFor="hero-budget" className="sr-only">
                    Budget
                  </label>
                  <select
                    id="hero-budget"
                    value={filters.priceRange}
                    onChange={(e) =>
                      onChangeFilters({ priceRange: e.target.value as PropertyFilters['priceRange'] })
                    }
                    className="h-11 w-full rounded-lg bg-transparent px-2 text-sm font-medium text-[#14221C] focus:bg-[#FAF7F0] focus:outline-none"
                  >
                    {budgetOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-1">
                  <button
                    type="submit"
                    aria-label="Search properties"
                    className="flex h-11 w-full items-center justify-center rounded-lg bg-[#123526] text-white transition-colors hover:bg-[#0C261B]"
                  >
                    <Search className="h-4 w-4" strokeWidth={2.2} />
                    <span className="ml-2 text-sm font-semibold sm:hidden">Search Homes</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href={buildGeneralWhatsAppUrl(whatsappDigits)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#B88A3B] px-5 py-2.5 text-sm font-semibold text-[#0C261B] transition-colors hover:bg-[#C99B4A] whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={2.1} />
                Chat on WhatsApp
              </a>
              <button
                type="button"
                onClick={onSearchSubmit}
                className="min-h-[46px] px-2 text-sm font-medium text-[#FAF7F0]/90 underline decoration-[#D8B268]/70 underline-offset-4 transition-colors hover:text-white whitespace-nowrap"
              >
                Browse all listings
              </button>
            </div>
          </div>

          {/* Right: Featured Residence Architectural Showcase (echoes reference image's right tower frame) */}
          {current && (
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() => onSelectProperty(current)}
                className="group relative block aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0C261B] text-left shadow-2xl shadow-black/25 lg:aspect-[5/6] lg:max-h-[470px]"
              >
                <PropertyImage
                  src={current.images[0]}
                  alt={`${current.title} in ${current.locality}, ${current.city}`}
                  priority
                  className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute right-0 bottom-0 left-0 p-5 sm:p-6">
                  <p className="text-xs font-medium text-[#F0D59B]">
                    {current.listingType === 'sale' ? 'For Sale' : 'For Rent'} · {current.bhk} BHK
                    {current.isSample ? ' · Sample' : ''}
                  </p>
                  <p className="mt-1 font-serif text-xl font-medium text-white sm:text-2xl">
                    {current.title}
                  </p>
                  <div className="mt-1.5 flex items-baseline justify-between gap-3 text-sm text-[#FAF7F0]/85">
                    <span className="truncate">
                      {current.locality}, {current.city}
                    </span>
                    <span className="shrink-0 font-semibold text-white tabular-nums">
                      {formatInrPrice(current.priceInr, current.listingType)}
                    </span>
                  </div>
                </div>
              </button>

              {slides.length > 1 && (
                <div className="mt-4 flex items-center justify-center gap-2 lg:justify-start">
                  {slides.map((slide, idx) => (
                    <button
                      key={slide.id}
                      type="button"
                      onClick={() => setActiveSlide(idx)}
                      aria-label={`Preview featured home ${idx + 1}: ${slide.title}`}
                      className={`h-1 rounded-full transition-all duration-200 ${
                        idx === activeSlide
                          ? 'w-10 bg-[#D8B268]'
                          : 'w-6 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
