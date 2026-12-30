export type ListingType = 'sale' | 'rent';
export type PropertyStatus = 'Available' | 'Sold' | 'Rented';
export type FurnishingType = 'Unfurnished' | 'Semi-Furnished' | 'Fully Furnished';

export interface PublicProperty {
  id: string;
  title: string;
  locality: string;
  city: string;
  priceInr: number;
  listingType: ListingType;
  bhk: number;
  areaSqft: number;
  furnishing: FurnishingType;
  description: string;
  images: string[];
  status: PropertyStatus;
  featured: boolean;
  isSample: boolean;
  likesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminProperty extends PublicProperty {
  hidden: boolean;
  exactAddress: string;
}

export interface SiteConfig {
  ownerName: string;
  phone: string;
  whatsappDigits: string;
  email: string;
  officeAddress: string;
  workingHours: string;
  instagramUrl: string;
  facebookUrl: string;
  linkedinUrl: string;
}

export interface PropertyFilters {
  query: string;
  city: string;
  listingType: 'all' | ListingType;
  bhk: 'all' | '1' | '2' | '3' | '4+';
  priceRange: 'all' | 'rent-low' | 'rent-mid' | 'rent-high' | 'sale-low' | 'sale-mid' | 'sale-high';
  sort: 'newest' | 'price-asc' | 'price-desc';
}
