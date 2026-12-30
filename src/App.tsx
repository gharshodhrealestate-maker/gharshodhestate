import { useCallback, useEffect, useMemo, useState } from 'react';
import { Lock, MessageCircle, RotateCcw, ShieldCheck, SlidersHorizontal } from 'lucide-react';
import type { PropertyFilters, PublicProperty, SiteConfig } from './types';
import {
  buildPropertyWhatsAppUrl,
  formatInrPrice,
  formatSqft,
  getOrCreateVisitorId,
  loadSavedIdsFromStorage,
  persistSavedIdsToStorage,
} from './utils/format';
import { AdminPanel } from './components/AdminPanel';
import { ContactFooter } from './components/ContactFooter';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Header, type AppView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PropertyCard } from './components/PropertyCard';
import { PropertyDetail } from './components/PropertyDetail';
import { PropertyImage } from './components/PropertyImage';
import { SavedView } from './components/SavedView';

const DEFAULT_FILTERS: PropertyFilters = {
  query: '',
  city: 'all',
  listingType: 'all',
  bhk: 'all',
  priceRange: 'all',
  sort: 'newest',
};

const DEFAULT_CONFIG: SiteConfig = {
  ownerName: '[Your Name]',
  phone: '+91 98765 43210',
  whatsappDigits: '9876543210',
  email: 'contact@gharshodh.example',
  officeAddress: '[Your Office Address], Pune & Mumbai, Maharashtra',
  workingHours: 'Mon – Sun · 9:30 AM – 7:30 PM',
  instagramUrl: 'https://instagram.com/',
  facebookUrl: 'https://facebook.com/',
  linkedinUrl: 'https://linkedin.com/',
};

function matchesPriceRange(p: PublicProperty, range: PropertyFilters['priceRange']): boolean {
  switch (range) {
    case 'rent-low':
      return p.listingType === 'rent' && p.priceInr < 45000;
    case 'rent-mid':
      return p.listingType === 'rent' && p.priceInr >= 45000 && p.priceInr <= 80000;
    case 'rent-high':
      return p.listingType === 'rent' && p.priceInr > 80000;
    case 'sale-low':
      return p.listingType === 'sale' && p.priceInr < 30000000;
    case 'sale-mid':
      return p.listingType === 'sale' && p.priceInr >= 30000000 && p.priceInr <= 55000000;
    case 'sale-high':
      return p.listingType === 'sale' && p.priceInr > 55000000;
    default:
      return true;
  }
}

export default function App() {
  const [view, setView] = useState<AppView>('home');
  const [properties, setProperties] = useState<PublicProperty[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_CONFIG);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedIdsFromStorage());
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [filters, setFilters] = useState<PropertyFilters>(DEFAULT_FILTERS);
  const [visitorId] = useState<string>(() => getOrCreateVisitorId());

  const fetchPublicData = useCallback(async () => {
    try {
      setLoadError(null);
      const [propsRes, configRes] = await Promise.all([
        fetch('/api/properties'),
        fetch('/api/config'),
      ]);
      if (!propsRes.ok) throw new Error('Unable to load properties right now.');
      const propsData = await propsRes.json();
      setProperties(Array.isArray(propsData.properties) ? propsData.properties : []);
      if (configRes.ok) {
        const cfgData = await configRes.json();
        if (cfgData.siteConfig) setSiteConfig(cfgData.siteConfig);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  // Dynamic document title & description per view for SEO friendliness
  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === selectedPropertyId) || null,
    [properties, selectedPropertyId]
  );

  useEffect(() => {
    if (view === 'detail' && selectedProperty) {
      document.title = `${selectedProperty.title} in ${selectedProperty.locality} – Ghar Shodh Real Estate`;
    } else if (view === 'saved') {
      document.title = 'Saved Homes – Ghar Shodh Real Estate';
    } else if (view === 'admin') {
      document.title = 'Admin Panel – Ghar Shodh Real Estate';
    } else {
      document.title = 'Ghar Shodh Real Estate – Curated Homes for Sale & Rent';
    }
  }, [view, selectedProperty]);

  const featuredProperties = useMemo(() => {
    const marked = properties.filter((p) => p.featured);
    return marked.length >= 3 ? marked.slice(0, 3) : properties.slice(0, 3);
  }, [properties]);

  const spotlightProperty = useMemo(() => {
    return (
      properties.find((p) => p.id === 'GS-102') ||
      featuredProperties[1] ||
      featuredProperties[0] ||
      null
    );
  }, [properties, featuredProperties]);

  const cities = useMemo(() => {
    return Array.from(new Set(properties.map((p) => p.city))).sort();
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const list = properties.filter((p) => {
      if (filters.listingType !== 'all' && p.listingType !== filters.listingType) return false;
      if (filters.city !== 'all' && p.city !== filters.city) return false;
      if (filters.bhk === '4+' && p.bhk < 4) return false;
      if (filters.bhk !== 'all' && filters.bhk !== '4+' && p.bhk !== Number(filters.bhk)) return false;
      if (!matchesPriceRange(p, filters.priceRange)) return false;
      if (q) {
        const haystack = `${p.title} ${p.locality} ${p.city} ${p.id}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (filters.sort === 'price-asc') {
      sorted.sort((a, b) => a.priceInr - b.priceInr);
    } else if (filters.sort === 'price-desc') {
      sorted.sort((a, b) => b.priceInr - a.priceInr);
    } else {
      sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return sorted;
  }, [properties, filters]);

  const hasActiveFilters =
    filters.query !== '' ||
    filters.city !== 'all' ||
    filters.listingType !== 'all' ||
    filters.bhk !== 'all' ||
    filters.priceRange !== 'all';

  const handleToggleLike = useCallback(
    async (id: string) => {
      const wasSaved = savedIds.includes(id);
      const nextSaved = wasSaved ? savedIds.filter((x) => x !== id) : [...savedIds, id];
      setSavedIds(nextSaved);
      persistSavedIdsToStorage(nextSaved);

      // Optimistic count adjustment
      setProperties((prev) =>
        prev.map((p) =>
          p.id === id ? { ...p, likesCount: Math.max(0, p.likesCount + (wasSaved ? -1 : 1)) } : p
        )
      );

      try {
        const res = await fetch(`/api/properties/${encodeURIComponent(id)}/like`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ visitorId }),
        });
        if (res.ok) {
          const data = await res.json();
          setProperties((prev) =>
            prev.map((p) => (p.id === id ? { ...p, likesCount: data.likesCount } : p))
          );
        }
      } catch {
        // Keep local saved state responsive even if network blips
      }
    },
    [savedIds, visitorId]
  );

  function handleNavigate(nextView: AppView, sectionId?: string) {
    setView(nextView);
    if (nextView === 'home') {
      setSelectedPropertyId(null);
      if (sectionId && sectionId !== 'top') {
        requestAnimationFrame(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleSelectProperty(property: PublicProperty) {
    setSelectedPropertyId(property.id);
    setView('detail');
  }

  function handleNavigateSection(sectionId: string) {
    handleNavigate('home', sectionId);
  }

  const hasSampleListings = properties.some((p) => p.isSample);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F0] text-[#14221C]">
      <Header
        currentView={view}
        savedCount={savedIds.length}
        isDarkHero={view === 'home'}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        {view === 'admin' ? (
          <AdminPanel
            onBackToSite={() => handleNavigate('home', 'top')}
            onDataChanged={fetchPublicData}
          />
        ) : view === 'saved' ? (
          <SavedView
            properties={properties}
            savedIds={savedIds}
            whatsappDigits={siteConfig.whatsappDigits}
            onToggleLike={handleToggleLike}
            onSelectProperty={handleSelectProperty}
            onBrowseAll={() => handleNavigate('home', 'properties')}
          />
        ) : view === 'detail' && selectedProperty ? (
          <PropertyDetail
            property={selectedProperty}
            isLiked={savedIds.includes(selectedProperty.id)}
            whatsappDigits={siteConfig.whatsappDigits}
            onBack={() => handleNavigate('home', 'properties')}
            onToggleLike={handleToggleLike}
          />
        ) : (
          <>
            {/* 1. Forest Green Hero with Right Architectural Showcase & Search Bar */}
            <HeroSection
              featured={featuredProperties}
              filters={filters}
              whatsappDigits={siteConfig.whatsappDigits}
              onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
              onSearchSubmit={() => handleNavigateSection('properties')}
              onSelectProperty={handleSelectProperty}
            />

            {/* 2. Featured Listings ("Places You'll Love", matching reference image) */}
            <section className="bg-white py-14 sm:py-18">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-[#123526] sm:text-4xl">
                      Places You&apos;ll Love
                    </h2>
                    <p className="mt-2 text-sm text-[#4B5852]">
                      Handpicked residences currently open for private visits.
                      {hasSampleListings ? ' Sample listings are labelled for preview.' : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('properties')}
                    className="text-sm font-semibold text-[#123526] underline decoration-[#B88A3B] underline-offset-4 hover:text-[#8A641F]"
                  >
                    View all homes
                  </button>
                </div>

                {loading ? (
                  <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-[390px] animate-pulse rounded-xl border border-[#EAE4D5] bg-[#FAF7F0]"
                      />
                    ))}
                  </div>
                ) : loadError ? (
                  <div className="mt-8 rounded-xl border border-[#E5C9C6] bg-[#FDF2F0] p-6 text-sm text-[#9E2A2B]">
                    {loadError}
                  </div>
                ) : (
                  <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {featuredProperties.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        isLiked={savedIds.includes(property.id)}
                        whatsappDigits={siteConfig.whatsappDigits}
                        onToggleLike={handleToggleLike}
                        onSelect={handleSelectProperty}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 3. Warm Cream About Band (matching reference image top-right cream panel + user's logo!) */}
            <section id="about" className="border-y border-[#E9E1CE] bg-[#FAF7F0] py-16 sm:py-20">
              <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
                <p className="text-xs font-semibold tracking-[0.14em] text-[#8A641F] uppercase">
                  About Ghar Shodh
                </p>

                <div className="mx-auto mt-5 max-w-[260px] overflow-hidden rounded-xl border border-[#E5DEC9] bg-[#FDFBF2] p-2">
                  <img
                    src="/assets/aistudio/ghar-shodh-logo_25f30fd0.jpg"
                    alt="Ghar Shodh Real Estate emblem"
                    className="h-auto w-full object-contain"
                  />
                </div>

                <h2 className="mx-auto mt-7 max-w-3xl font-serif text-2xl font-medium leading-relaxed text-[#123526] sm:text-3xl">
                  A home is more than square footage—it is where daily calm, light, and family roots come together.
                </h2>

                <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-[#4B5852] sm:text-base">
                  At Ghar Shodh Real Estate, every listing is personally reviewed for neighbourhood quality, fair pricing, and transparent terms. To respect homeowner privacy, exact building and flat addresses are never published online and are shared only when you enquire directly.
                </p>

                <dl className="mx-auto mt-10 grid max-w-3xl grid-cols-2 gap-6 border-t border-[#E5DEC9] pt-8 sm:grid-cols-4">
                  <div>
                    <dd className="font-serif text-3xl font-semibold text-[#123526] tabular-nums">
                      {properties.length}
                    </dd>
                    <dt className="mt-1 text-xs font-medium text-[#64706A]">Curated Homes</dt>
                  </div>
                  <div>
                    <dd className="font-serif text-3xl font-semibold text-[#123526] tabular-nums">
                      {cities.length || 2}
                    </dd>
                    <dt className="mt-1 text-xs font-medium text-[#64706A]">Cities Covered</dt>
                  </div>
                  <div>
                    <dd className="font-serif text-3xl font-semibold text-[#123526] tabular-nums">
                      100%
                    </dd>
                    <dt className="mt-1 text-xs font-medium text-[#64706A]">Address Privacy</dt>
                  </div>
                  <div>
                    <dd className="font-serif text-3xl font-semibold text-[#123526] tabular-nums">
                      Direct
                    </dd>
                    <dt className="mt-1 text-xs font-medium text-[#64706A]">WhatsApp Advisory</dt>
                  </div>
                </dl>
              </div>
            </section>

            {/* 4. Full Property Catalog with Filters & Sorting */}
            <section id="properties" className="bg-white py-16 sm:py-20">
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl font-semibold text-[#123526] sm:text-4xl">
                      Browse All Properties
                    </h2>
                    <p className="mt-2 text-sm text-[#4B5852]">
                      Filter by locality, BHK, budget, or listing type.
                      {hasSampleListings ? ' Currently showing clearly marked sample listings.' : ''}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-[#64706A] tabular-nums">
                    Showing {filteredProperties.length} of {properties.length}
                  </p>
                </div>

                {/* Clean Filter Bar */}
                <div className="mt-7 rounded-xl border border-[#E5DEC9] bg-[#FAF7F0] p-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <div className="lg:col-span-2">
                      <label htmlFor="filter-search" className="sr-only">
                        Search locality or title
                      </label>
                      <input
                        id="filter-search"
                        type="text"
                        value={filters.query}
                        onChange={(e) => setFilters((prev) => ({ ...prev, query: e.target.value }))}
                        placeholder="Search locality, city, or property ID"
                        className="h-11 w-full rounded-lg border border-[#DCD3BE] bg-white px-3 text-sm text-[#14221C] placeholder:text-[#64706A] focus:border-[#123526] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="filter-type" className="sr-only">
                        Sale or Rent
                      </label>
                      <select
                        id="filter-type"
                        value={filters.listingType}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            listingType: e.target.value as PropertyFilters['listingType'],
                            priceRange: 'all',
                          }))
                        }
                        className="h-11 w-full rounded-lg border border-[#DCD3BE] bg-white px-3 text-sm text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="all">Sale &amp; Rent</option>
                        <option value="sale">For Sale</option>
                        <option value="rent">For Rent</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-city" className="sr-only">
                        City
                      </label>
                      <select
                        id="filter-city"
                        value={filters.city}
                        onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
                        className="h-11 w-full rounded-lg border border-[#DCD3BE] bg-white px-3 text-sm text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="all">All Cities</option>
                        {cities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-bhk" className="sr-only">
                        BHK
                      </label>
                      <select
                        id="filter-bhk"
                        value={filters.bhk}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            bhk: e.target.value as PropertyFilters['bhk'],
                          }))
                        }
                        className="h-11 w-full rounded-lg border border-[#DCD3BE] bg-white px-3 text-sm text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="all">Any BHK</option>
                        <option value="1">1 BHK</option>
                        <option value="2">2 BHK</option>
                        <option value="3">3 BHK</option>
                        <option value="4+">4+ BHK</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-sort" className="sr-only">
                        Sort listings
                      </label>
                      <select
                        id="filter-sort"
                        value={filters.sort}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            sort: e.target.value as PropertyFilters['sort'],
                          }))
                        }
                        className="h-11 w-full rounded-lg border border-[#DCD3BE] bg-white px-3 text-sm font-medium text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="newest">Newest First</option>
                        <option value="price-asc">Price: Low to High</option>
                        <option value="price-desc">Price: High to Low</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#8A641F]" />
                      <select
                        aria-label="Filter by price range"
                        value={filters.priceRange}
                        onChange={(e) =>
                          setFilters((prev) => ({
                            ...prev,
                            priceRange: e.target.value as PropertyFilters['priceRange'],
                          }))
                        }
                        className="h-9 rounded-md border border-[#DCD3BE] bg-white px-2.5 text-xs font-medium text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="all">All Price Ranges</option>
                        <option value="rent-low">Rent: Under ₹45,000 / mo</option>
                        <option value="rent-mid">Rent: ₹45,000 – ₹80,000 / mo</option>
                        <option value="rent-high">Rent: ₹80,000+ / mo</option>
                        <option value="sale-low">Sale: Under ₹3 Cr</option>
                        <option value="sale-mid">Sale: ₹3 Cr – ₹5.5 Cr</option>
                        <option value="sale-high">Sale: ₹5.5 Cr+</option>
                      </select>
                    </div>

                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#123526] hover:text-[#8A641F]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reset filters
                      </button>
                    )}
                  </div>
                </div>

                {filteredProperties.length === 0 ? (
                  <div className="mt-10 rounded-2xl border border-[#E5DEC9] bg-[#FAF7F0] p-10 text-center">
                    <h3 className="font-serif text-xl font-semibold text-[#123526]">
                      No homes match those filters
                    </h3>
                    <p className="mt-2 text-sm text-[#4B5852]">
                      Try widening your budget or clearing your locality search.
                    </p>
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="mt-5 min-h-[42px] rounded-lg bg-[#123526] px-5 text-sm font-semibold text-white hover:bg-[#0C261B]"
                    >
                      Show All Homes
                    </button>
                  </div>
                ) : (
                  <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredProperties.map((property) => (
                      <PropertyCard
                        key={property.id}
                        property={property}
                        isLiked={savedIds.includes(property.id)}
                        whatsappDigits={siteConfig.whatsappDigits}
                        onToggleLike={handleToggleLike}
                        onSelect={handleSelectProperty}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* 5. Property of the Week Spotlight (matching reference image split band) */}
            {spotlightProperty && (
              <section className="border-t border-[#E9E1CE] bg-[#F2ECE0] py-16 sm:py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
                    <div className="flex flex-col justify-center lg:col-span-5">
                      <p className="text-xs font-semibold tracking-[0.14em] text-[#8A641F] uppercase">
                        Property of the Week
                        {spotlightProperty.isSample ? ' · Sample' : ''}
                      </p>
                      <h2 className="mt-3 font-serif text-3xl font-semibold text-[#123526] sm:text-4xl">
                        {spotlightProperty.title}
                      </h2>
                      <p className="mt-2 text-sm font-medium text-[#4B5852]">
                        {spotlightProperty.locality}, {spotlightProperty.city} ·{' '}
                        {spotlightProperty.bhk} BHK · {formatSqft(spotlightProperty.areaSqft)}
                      </p>
                      <p className="mt-4 text-sm leading-relaxed text-[#4B5852] sm:text-base">
                        {spotlightProperty.description}
                      </p>
                      <p className="mt-5 font-serif text-2xl font-semibold text-[#123526] tabular-nums">
                        {formatInrPrice(spotlightProperty.priceInr, spotlightProperty.listingType)}
                      </p>

                      <div className="mt-6 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleSelectProperty(spotlightProperty)}
                          className="min-h-[46px] rounded-lg bg-[#123526] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0C261B]"
                        >
                          View Details
                        </button>
                        <a
                          href={buildPropertyWhatsAppUrl(
                            siteConfig.whatsappDigits,
                            spotlightProperty
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-[#1D6F47] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#165938]"
                        >
                          <MessageCircle className="h-4 w-4" strokeWidth={2} />
                          Enquire on WhatsApp
                        </a>
                      </div>
                    </div>

                    <div className="lg:col-span-7">
                      <button
                        type="button"
                        onClick={() => handleSelectProperty(spotlightProperty)}
                        className="group block h-full min-h-[280px] w-full overflow-hidden rounded-2xl border border-[#DDD3BE] bg-[#123526]"
                      >
                        <PropertyImage
                          src={spotlightProperty.images[0]}
                          alt={`${spotlightProperty.title} in ${spotlightProperty.locality}`}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        />
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* 6. Trust Pillars Strip (matching reference image "Your Gateway...") */}
            <section className="bg-[#FAF7F0] py-16 sm:py-18">
              <div className="mx-auto max-w-6xl px-4 text-center sm:px-6 lg:px-8">
                <h2 className="font-serif text-3xl font-semibold text-[#123526]">
                  Your Trusted Guide to Finding Home
                </h2>
                <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                  <div className="px-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#123526] text-[#FAF7F0]">
                      <ShieldCheck className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <h3 className="mt-4 font-serif text-lg font-semibold text-[#123526]">
                      Curated &amp; Verified Homes
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B5852]">
                      Every apartment, villa, and bungalow is carefully selected for layout, neighbourhood, and lasting value.
                    </p>
                  </div>

                  <div className="px-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#123526] text-[#FAF7F0]">
                      <Lock className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <h3 className="mt-4 font-serif text-lg font-semibold text-[#123526]">
                      Strict Address Privacy
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B5852]">
                      Only the locality and city appear publicly. Exact flat and building details are shared exclusively on direct enquiry.
                    </p>
                  </div>

                  <div className="px-3">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg bg-[#123526] text-[#FAF7F0]">
                      <MessageCircle className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <h3 className="mt-4 font-serif text-lg font-semibold text-[#123526]">
                      Direct WhatsApp Support
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B5852]">
                      Message once with the property ID to receive floor plans, pricing clarifications, and convenient visit slots.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {view !== 'admin' && (
        <ContactFooter
          siteConfig={siteConfig}
          onOpenAdmin={() => handleNavigate('admin')}
          onNavigateSection={handleNavigateSection}
        />
      )}

      {view !== 'admin' && <FloatingWhatsApp whatsappDigits={siteConfig.whatsappDigits} />}
    </div>
  );
}
