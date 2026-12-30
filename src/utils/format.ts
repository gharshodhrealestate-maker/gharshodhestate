import type { ListingType, PublicProperty } from '../types';

export function formatInrPrice(amount: number, listingType: ListingType): string {
  if (!Number.isFinite(amount) || amount <= 0) {
    return 'Price on request';
  }

  let formatted: string;
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    formatted = `₹${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.00$/, '')} Cr`;
  } else if (amount >= 100000) {
    const lakh = amount / 100000;
    formatted = `₹${lakh >= 10 ? lakh.toFixed(1).replace(/\.0$/, '') : lakh.toFixed(2).replace(/\.00$/, '')} Lakh`;
  } else {
    formatted = `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }

  return listingType === 'rent' ? `${formatted} / mo` : formatted;
}

export function formatSqft(areaSqft: number): string {
  return `${Math.round(areaSqft).toLocaleString('en-IN')} sq ft`;
}

export function sanitizeWhatsappDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10).padStart(10, '0');
}

export function buildPropertyWhatsAppUrl(
  whatsappDigits: string,
  property: Pick<PublicProperty, 'id' | 'title' | 'bhk' | 'locality' | 'priceInr' | 'listingType'>
): string {
  const digits = sanitizeWhatsappDigits(whatsappDigits || '9876543210');
  const priceText = formatInrPrice(property.priceInr, property.listingType);
  const message = `Hi, I'm interested in ${property.title}, ${property.bhk} BHK, ${property.locality}, ${priceText} (ID: ${property.id}). Please share details.`;
  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;
}

export function buildGeneralWhatsAppUrl(whatsappDigits: string, customMessage?: string): string {
  const digits = sanitizeWhatsappDigits(whatsappDigits || '9876543210');
  const message =
    customMessage ||
    "Hi Ghar Shodh Real Estate, I'm looking for a home and would like to speak with an advisor. Please help me with available options.";
  return `https://wa.me/91${digits}?text=${encodeURIComponent(message)}`;
}

export function isSafeHref(url: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getOrCreateVisitorId(): string {
  try {
    const key = 'gharshodh_visitor_id';
    const existing = window.localStorage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const id = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    window.localStorage.setItem(key, id);
    return id;
  } catch {
    return 'anonymous_session';
  }
}

export function loadSavedIdsFromStorage(): string[] {
  try {
    const raw = window.localStorage.getItem('gharshodh_saved_ids');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function persistSavedIdsToStorage(ids: string[]): void {
  try {
    window.localStorage.setItem('gharshodh_saved_ids', JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}
