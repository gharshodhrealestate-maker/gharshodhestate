import { ArrowLeft, Heart } from 'lucide-react';
import type { PublicProperty } from '../types';
import { PropertyCard } from './PropertyCard';

interface SavedViewProps {
  properties: PublicProperty[];
  savedIds: string[];
  whatsappDigits: string;
  onToggleLike: (id: string) => void;
  onSelectProperty: (property: PublicProperty) => void;
  onBrowseAll: () => void;
}

export function SavedView({
  properties,
  savedIds,
  whatsappDigits,
  onToggleLike,
  onSelectProperty,
  onBrowseAll,
}: SavedViewProps) {
  const savedProperties = properties.filter((p) => savedIds.includes(p.id));

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <button
        type="button"
        onClick={onBrowseAll}
        className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-[#123526] transition-colors hover:text-[#8A641F]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} />
        Back to All Homes
      </button>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-b border-[#E5DEC9] pb-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123526] sm:text-4xl">
            Saved Properties
          </h1>
          <p className="mt-2 text-sm text-[#4B5852]">
            Homes you liked are kept right here on this device—no account required.
          </p>
        </div>
        <p className="text-sm font-medium text-[#64706A] tabular-nums">
          {savedProperties.length} {savedProperties.length === 1 ? 'home' : 'homes'} saved
        </p>
      </div>

      {savedProperties.length === 0 ? (
        <div className="mx-auto mt-14 max-w-md rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF7F0] text-[#8A641F]">
            <Heart className="h-5 w-5" strokeWidth={1.8} />
          </div>
          <h2 className="mt-4 font-serif text-xl font-semibold text-[#123526]">
            No saved homes yet
          </h2>
          <p className="mt-2 text-sm text-[#4B5852]">
            Tap the heart icon on any listing to shortlist homes and compare them later.
          </p>
          <button
            type="button"
            onClick={onBrowseAll}
            className="mt-6 min-h-[44px] rounded-lg bg-[#123526] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C261B]"
          >
            Explore Listings
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {savedProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              isLiked
              whatsappDigits={whatsappDigits}
              onToggleLike={onToggleLike}
              onSelect={onSelectProperty}
            />
          ))}
        </div>
      )}
    </section>
  );
}
