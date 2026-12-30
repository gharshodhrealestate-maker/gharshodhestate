import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AdminProperty, FurnishingType, ListingType, PropertyStatus, PublicProperty, SiteConfig } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Data storage directory (kept outside public/ so private addresses are never statically served)
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOAD_DIR = path.resolve(DATA_DIR, 'uploads');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

// Session secret stays purely in memory when not provided via env
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredPropertyRecord {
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
  hidden: boolean;
  featured: boolean;
  isSample: boolean;
  baseLikes: number;
  createdAt: string;
  updatedAt: string;
}

interface DataStore {
  version: number;
  adminPasswordHash: string | null;
  siteConfig: SiteConfig;
  publicProperties: StoredPropertyRecord[];
  // Strictly isolated admin-only map: propertyId -> exact address
  privateAddresses: Record<string, string>;
  // Opaque hashed visitor IDs per property ID for account-free likes
  likedBy: Record<string, string[]>;
}

const VALID_LISTING_TYPES: ListingType[] = ['sale', 'rent'];
const VALID_STATUSES: PropertyStatus[] = ['Available', 'Sold', 'Rented'];
const VALID_FURNISHING: FurnishingType[] = ['Unfurnished', 'Semi-Furnished', 'Fully Furnished'];

const INITIAL_SAMPLE_PROPERTIES: StoredPropertyRecord[] = [
  {
    id: 'GS-101',
    title: 'Sky Terrace Residence',
    locality: 'Bandra West',
    city: 'Mumbai',
    priceInr: 48500000,
    listingType: 'sale',
    bhk: 3,
    areaSqft: 1680,
    furnishing: 'Semi-Furnished',
    description:
      'Elevated corner 3 BHK overlooking lush coastal palms with deep shaded balconies, natural sandstone cladding, Italian marble flooring, and two covered parking bays in a boutique gated tower.',
    images: ['/src/assets/images/prop_bandra_sky_apt_1798620850058.jpg'],
    status: 'Available',
    hidden: false,
    featured: true,
    isSample: true,
    baseLikes: 18,
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'GS-102',
    title: 'Contemporary Garden Villa',
    locality: 'Koregaon Park',
    city: 'Pune',
    priceInr: 64000000,
    listingType: 'sale',
    bhk: 4,
    areaSqft: 3450,
    furnishing: 'Fully Furnished',
    description:
      'Architect-designed 4 BHK limestone and teak villa featuring a private lap pool, cantilevered upper terrace, double-height living pavilion, and landscaped frangipani lawn minutes from quiet tree-lined lanes.',
    images: ['/src/assets/images/prop_koregaon_villa_1798620848806.jpg'],
    status: 'Available',
    hidden: false,
    featured: true,
    isSample: true,
    baseLikes: 29,
    createdAt: '2026-12-22T10:30:00.000Z',
    updatedAt: '2026-12-22T10:30:00.000Z',
  },
  {
    id: 'GS-103',
    title: 'Lakeview High-Rise Home',
    locality: 'Powai',
    city: 'Mumbai',
    priceInr: 68000,
    listingType: 'rent',
    bhk: 2,
    areaSqft: 1140,
    furnishing: 'Fully Furnished',
    description:
      'Sunlit 2 BHK apartment framed by floor-to-ceiling sliding glass opening directly toward tranquil lake and hillside views. Thoughtfully styled with walnut cabinetry, brass lighting, modular kitchen, and ready-to-move comfort.',
    images: ['/src/assets/images/prop_powai_lakeview_1798620848048.jpg'],
    status: 'Available',
    hidden: false,
    featured: true,
    isSample: true,
    baseLikes: 14,
    createdAt: '2026-12-24T08:15:00.000Z',
    updatedAt: '2026-12-24T08:15:00.000Z',
  },
  {
    id: 'GS-104',
    title: 'Corner Penthouse Deck',
    locality: 'Baner',
    city: 'Pune',
    priceInr: 26500000,
    listingType: 'sale',
    bhk: 3,
    areaSqft: 2290,
    furnishing: 'Semi-Furnished',
    description:
      'Expansive top-floor 3 BHK residence wrapped in a timber deck terrace ideal for sunset gatherings. Features unobstructed west-facing horizon views, acoustic glazing, private study alcove, and concierge lobby access.',
    images: ['/src/assets/images/prop_baner_penthouse_1798620850574.jpg'],
    status: 'Available',
    hidden: false,
    featured: false,
    isSample: true,
    baseLikes: 21,
    createdAt: '2026-12-25T11:00:00.000Z',
    updatedAt: '2026-12-25T11:00:00.000Z',
  },
  {
    id: 'GS-105',
    title: 'Courtyard Garden Apartment',
    locality: 'Kalyani Nagar',
    city: 'Pune',
    priceInr: 42000,
    listingType: 'rent',
    bhk: 2,
    areaSqft: 1080,
    furnishing: 'Semi-Furnished',
    description:
      'Calm mid-rise 2 BHK overlooking landscaped walking courts and shaded water features. Offers generous cross-ventilation, wide planted balconies, wardrobe fittings, and effortless connectivity to cafes and business parks.',
    images: ['/src/assets/images/prop_kalyani_courtyard_1798620852045.jpg'],
    status: 'Available',
    hidden: false,
    featured: false,
    isSample: true,
    baseLikes: 9,
    createdAt: '2026-12-26T14:20:00.000Z',
    updatedAt: '2026-12-26T14:20:00.000Z',
  },
  {
    id: 'GS-106',
    title: 'Heritage Teak Bungalow',
    locality: 'Aundh',
    city: 'Pune',
    priceInr: 52000000,
    listingType: 'sale',
    bhk: 4,
    areaSqft: 3120,
    furnishing: 'Unfurnished',
    description:
      'Independent 4 BHK family bungalow blending terracotta rooflines with solid teak joinery and gated stone parking framed by mature rain trees and bougainvillea. Ideal for buyers seeking lasting privacy and generous plot space.',
    images: ['/src/assets/images/prop_aundh_bungalow_1798620850667.jpg'],
    status: 'Available',
    hidden: false,
    featured: false,
    isSample: true,
    baseLikes: 16,
    createdAt: '2026-12-27T16:45:00.000Z',
    updatedAt: '2026-12-27T16:45:00.000Z',
  },
];

// Admin-only exact addresses — NEVER exposed on public routes
const INITIAL_PRIVATE_ADDRESSES: Record<string, string> = {
  'GS-101': 'Flat 1204, Sea Crest Residences, Lane 14, Pali Hill, Bandra West, Mumbai 400050',
  'GS-102': 'Villa 04, Banyan Grove Enclave, North Main Road Lane 6, Koregaon Park, Pune 411001',
  'GS-103': 'Apt 1902, Emerald Crest, Lake Boulevard, Hiranandani Gardens, Powai, Mumbai 400076',
  'GS-104': 'Penthouse 1601, Skyline Ridge, Pancard Club Road, Baner, Pune 411045',
  'GS-105': 'Flat 302, Vedanta Courtyard, Central Avenue Lane 3, Kalyani Nagar, Pune 411006',
  'GS-106': 'Bungalow 11, Gulmohar Park Society, ITI Road, Aundh, Pune 411007',
};

function normalizeWhatsapp(raw?: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.length >= 10 ? digits.slice(-10) : '9876543210';
}

function createInitialStore(): DataStore {
  const envWa = normalizeWhatsapp(process.env.OWNER_WHATSAPP_NUMBER);
  return {
    version: 1,
    adminPasswordHash: null,
    siteConfig: {
      ownerName: '[Your Name]',
      phone: process.env.OWNER_WHATSAPP_NUMBER ? `+91 ${envWa}` : '+91 98765 43210',
      whatsappDigits: envWa,
      email: 'contact@gharshodh.example',
      officeAddress: '[Your Office Address], Pune & Mumbai, Maharashtra',
      workingHours: 'Mon – Sun · 9:30 AM – 7:30 PM',
      instagramUrl: 'https://instagram.com/',
      facebookUrl: 'https://facebook.com/',
      linkedinUrl: 'https://linkedin.com/',
    },
    publicProperties: INITIAL_SAMPLE_PROPERTIES,
    privateAddresses: INITIAL_PRIVATE_ADDRESSES,
    likedBy: {},
  };
}

function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function loadStore(): DataStore {
  ensureDirectories();
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(STORE_PATH, 'utf-8')) as Partial<DataStore>;
    const fallback = createInitialStore();
    return {
      version: 1,
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      siteConfig: { ...fallback.siteConfig, ...(parsed.siteConfig || {}) },
      publicProperties: Array.isArray(parsed.publicProperties) ? parsed.publicProperties : fallback.publicProperties,
      privateAddresses:
        parsed.privateAddresses && typeof parsed.privateAddresses === 'object'
          ? parsed.privateAddresses
          : fallback.privateAddresses,
      likedBy: parsed.likedBy && typeof parsed.likedBy === 'object' ? parsed.likedBy : {},
    };
  } catch {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: DataStore): void {
  ensureDirectories();
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

let store = loadStore();

// Security & validation helpers
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

function verifyAdminPassword(candidate: string): boolean {
  if (!candidate || typeof candidate !== 'string') return false;
  const envPass = process.env.ADMIN_PASSWORD?.trim();
  if (envPass) {
    // Timing-safe comparison via SHA-256 digests so lengths do not leak
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (!store.adminPasswordHash) return false;
  return verifyPasswordHash(candidate, store.adminPasswordHash);
}

function signSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  next();
}

function hashVisitorId(visitorId: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(visitorId).digest('hex').slice(0, 24);
}

function getLikesCount(record: StoredPropertyRecord): number {
  const voters = store.likedBy[record.id];
  return record.baseLikes + (Array.isArray(voters) ? voters.length : 0);
}

// STRICT ALLOWLIST PROJECTION — guaranteed to never emit exactAddress or hidden metadata
function toPublicProperty(record: StoredPropertyRecord): PublicProperty {
  return {
    id: record.id,
    title: record.title,
    locality: record.locality,
    city: record.city,
    priceInr: record.priceInr,
    listingType: record.listingType,
    bhk: record.bhk,
    areaSqft: record.areaSqft,
    furnishing: record.furnishing,
    description: record.description,
    images: record.images,
    status: record.status,
    featured: record.featured,
    isSample: record.isSample,
    likesCount: getLikesCount(record),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

function toAdminProperty(record: StoredPropertyRecord): AdminProperty {
  return {
    ...toPublicProperty(record),
    hidden: record.hidden,
    exactAddress: store.privateAddresses[record.id] || '',
  };
}

function isSafeImageUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  if (trimmed.startsWith('/')) {
    return (
      !trimmed.startsWith('//') &&
      (trimmed.startsWith('/uploads/') ||
        trimmed.startsWith('/src/assets/images/') ||
        trimmed.startsWith('/assets/'))
    );
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeExternalUrl(url: string): boolean {
  if (typeof url !== 'string' || !url.trim()) return true;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function generatePropertyId(): string {
  const existingNums = store.publicProperties
    .map((p) => {
      const m = /^GS-(\d+)$/.exec(p.id);
      return m ? Number(m[1]) : 100;
    })
    .filter((n) => Number.isFinite(n));
  const next = (existingNums.length > 0 ? Math.max(...existingNums) : 100) + 1;
  return `GS-${next}`;
}

// Simple in-memory rate limit for admin login attempts
const loginAttempts = new Map<string, { count: number; resetAt: number }>();
function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

function detectImageExtension(buffer: Buffer, mime: string): 'jpg' | 'png' | 'webp' | null {
  if (mime === 'image/jpeg' && buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }
  if (
    mime === 'image/png' &&
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'png';
  }
  if (
    mime === 'image/webp' &&
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '10mb' }));

// Baseline security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Safe static serving for admin-uploaded property images
app.get('/uploads/:filename', (req, res) => {
  const filename = req.params.filename || '';
  if (!/^[a-f0-9-]{8,64}\.(jpg|png|webp)$/i.test(filename)) {
    res.status(404).end();
    return;
  }
  const resolved = path.resolve(UPLOAD_DIR, filename);
  if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).end();
    return;
  }
  const ext = path.extname(filename).toLowerCase();
  const contentType = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.sendFile(resolved);
});

// --- PUBLIC API (strictly excludes exactAddress and hidden listings) ---

app.get('/api/config', (_req, res) => {
  res.json({ siteConfig: store.siteConfig });
});

app.get('/api/properties', (_req, res) => {
  const visible = store.publicProperties
    .filter((p) => !p.hidden)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toPublicProperty);
  res.json({ properties: visible });
});

app.get('/api/properties/:id', (req, res) => {
  const id = sanitizeText(req.params.id, 32);
  const found = store.publicProperties.find((p) => p.id === id && !p.hidden);
  if (!found) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  res.json({ property: toPublicProperty(found) });
});

app.post('/api/properties/:id/like', (req, res) => {
  const id = sanitizeText(req.params.id, 32);
  const found = store.publicProperties.find((p) => p.id === id && !p.hidden);
  if (!found) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const rawVisitorId = sanitizeText(req.body?.visitorId, 64);
  if (!rawVisitorId || rawVisitorId.length < 6) {
    res.status(400).json({ error: 'Valid visitor identifier required.' });
    return;
  }
  const voterHash = hashVisitorId(rawVisitorId);
  const current = Array.isArray(store.likedBy[id]) ? store.likedBy[id] : [];
  const idx = current.indexOf(voterHash);
  let liked: boolean;
  if (idx >= 0) {
    current.splice(idx, 1);
    liked = false;
  } else {
    current.push(voterHash);
    liked = true;
  }
  store.likedBy[id] = current;
  saveStore(store);
  res.json({ liked, likesCount: getLikesCount(found) });
});

// --- ADMIN AUTH API ---

app.get('/api/admin/status', (req, res) => {
  const usesEnvPassword = Boolean(process.env.ADMIN_PASSWORD?.trim());
  const needsSetup = !usesEnvPassword && !store.adminPasswordHash;
  const authHeader = req.headers.authorization || '';
  const authenticated = authHeader.startsWith('Bearer ') && verifySessionToken(authHeader.slice(7).trim());
  res.json({ needsSetup, usesEnvPassword, authenticated });
});

app.post('/api/admin/setup', (req, res) => {
  if (process.env.ADMIN_PASSWORD?.trim() || store.adminPasswordHash) {
    res.status(409).json({ error: 'Admin password is already configured.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Choose a password between 8 and 128 characters.' });
    return;
  }
  store.adminPasswordHash = hashPassword(password);
  saveStore(store);
  const token = signSessionToken();
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const ip = req.ip || 'unknown';
  if (!checkLoginRateLimit(ip)) {
    res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
    return;
  }
  const usesEnvPassword = Boolean(process.env.ADMIN_PASSWORD?.trim());
  if (!usesEnvPassword && !store.adminPasswordHash) {
    res.status(409).json({ error: 'Admin password not configured yet. Please complete first-run setup.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!verifyAdminPassword(password)) {
    res.status(401).json({ error: 'Incorrect password. Please try again.' });
    return;
  }
  loginAttempts.delete(ip);
  const token = signSessionToken();
  res.json({ token });
});

// --- PROTECTED ADMIN CRUD API (includes private exactAddress) ---

app.get('/api/admin/properties', requireAdmin, (_req, res) => {
  const all = store.publicProperties
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map(toAdminProperty);
  res.json({ properties: all, siteConfig: store.siteConfig });
});

app.post('/api/admin/properties', requireAdmin, (req, res) => {
  const body = req.body || {};
  const title = sanitizeText(body.title, 120);
  const locality = sanitizeText(body.locality, 80);
  const city = sanitizeText(body.city, 60);
  const priceInr = Number(body.priceInr);
  const listingType = body.listingType as ListingType;
  const bhk = Number(body.bhk);
  const areaSqft = Number(body.areaSqft);
  const furnishing = body.furnishing as FurnishingType;
  const description = sanitizeText(body.description, 2000);
  const status = (body.status || 'Available') as PropertyStatus;
  const hidden = Boolean(body.hidden);
  const featured = Boolean(body.featured);
  const isSample = Boolean(body.isSample);
  const exactAddress = sanitizeText(body.exactAddress, 400);
  const rawImages: unknown[] = Array.isArray(body.images) ? body.images : [];
  const images = rawImages
    .filter((u): u is string => typeof u === 'string' && isSafeImageUrl(u))
    .slice(0, 12);

  if (!title || !locality || !city) {
    res.status(400).json({ error: 'Title, locality, and city are required.' });
    return;
  }
  if (!Number.isFinite(priceInr) || priceInr <= 0) {
    res.status(400).json({ error: 'Enter a valid price in ₹.' });
    return;
  }
  if (!VALID_LISTING_TYPES.includes(listingType)) {
    res.status(400).json({ error: 'Listing type must be sale or rent.' });
    return;
  }
  if (!Number.isInteger(bhk) || bhk < 1 || bhk > 12) {
    res.status(400).json({ error: 'BHK must be a whole number between 1 and 12.' });
    return;
  }
  if (!Number.isFinite(areaSqft) || areaSqft <= 0 || areaSqft > 100000) {
    res.status(400).json({ error: 'Enter a valid area in sq ft.' });
    return;
  }
  if (!VALID_FURNISHING.includes(furnishing)) {
    res.status(400).json({ error: 'Invalid furnishing option.' });
    return;
  }
  if (!VALID_STATUSES.includes(status)) {
    res.status(400).json({ error: 'Invalid property status.' });
    return;
  }

  const id = generatePropertyId();
  const now = new Date().toISOString();
  const record: StoredPropertyRecord = {
    id,
    title,
    locality,
    city,
    priceInr: Math.round(priceInr),
    listingType,
    bhk,
    areaSqft: Math.round(areaSqft),
    furnishing,
    description,
    images,
    status,
    hidden,
    featured,
    isSample,
    baseLikes: 0,
    createdAt: now,
    updatedAt: now,
  };

  store.publicProperties.unshift(record);
  if (exactAddress) {
    store.privateAddresses[id] = exactAddress;
  } else {
    store.privateAddresses[id] = '';
  }
  saveStore(store);

  res.status(201).json({ property: toAdminProperty(record) });
});

app.put('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const id = sanitizeText(req.params.id, 32);
  const idx = store.publicProperties.findIndex((p) => p.id === id);
  if (idx < 0) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const existing = store.publicProperties[idx];
  const body = req.body || {};

  if (body.title !== undefined) {
    const title = sanitizeText(body.title, 120);
    if (!title) {
      res.status(400).json({ error: 'Title cannot be empty.' });
      return;
    }
    existing.title = title;
  }
  if (body.locality !== undefined) {
    const locality = sanitizeText(body.locality, 80);
    if (!locality) {
      res.status(400).json({ error: 'Locality cannot be empty.' });
      return;
    }
    existing.locality = locality;
  }
  if (body.city !== undefined) {
    const city = sanitizeText(body.city, 60);
    if (!city) {
      res.status(400).json({ error: 'City cannot be empty.' });
      return;
    }
    existing.city = city;
  }
  if (body.priceInr !== undefined) {
    const priceInr = Number(body.priceInr);
    if (!Number.isFinite(priceInr) || priceInr <= 0) {
      res.status(400).json({ error: 'Enter a valid price in ₹.' });
      return;
    }
    existing.priceInr = Math.round(priceInr);
  }
  if (body.listingType !== undefined) {
    if (!VALID_LISTING_TYPES.includes(body.listingType)) {
      res.status(400).json({ error: 'Listing type must be sale or rent.' });
      return;
    }
    existing.listingType = body.listingType;
  }
  if (body.bhk !== undefined) {
    const bhk = Number(body.bhk);
    if (!Number.isInteger(bhk) || bhk < 1 || bhk > 12) {
      res.status(400).json({ error: 'BHK must be a whole number between 1 and 12.' });
      return;
    }
    existing.bhk = bhk;
  }
  if (body.areaSqft !== undefined) {
    const areaSqft = Number(body.areaSqft);
    if (!Number.isFinite(areaSqft) || areaSqft <= 0 || areaSqft > 100000) {
      res.status(400).json({ error: 'Enter a valid area in sq ft.' });
      return;
    }
    existing.areaSqft = Math.round(areaSqft);
  }
  if (body.furnishing !== undefined) {
    if (!VALID_FURNISHING.includes(body.furnishing)) {
      res.status(400).json({ error: 'Invalid furnishing option.' });
      return;
    }
    existing.furnishing = body.furnishing;
  }
  if (body.description !== undefined) {
    existing.description = sanitizeText(body.description, 2000);
  }
  if (body.status !== undefined) {
    if (!VALID_STATUSES.includes(body.status)) {
      res.status(400).json({ error: 'Invalid property status.' });
      return;
    }
    existing.status = body.status;
  }
  if (body.hidden !== undefined) {
    existing.hidden = Boolean(body.hidden);
  }
  if (body.featured !== undefined) {
    existing.featured = Boolean(body.featured);
  }
  if (body.isSample !== undefined) {
    existing.isSample = Boolean(body.isSample);
  }
  if (Array.isArray(body.images)) {
    existing.images = body.images
      .filter((u: unknown): u is string => typeof u === 'string' && isSafeImageUrl(u))
      .slice(0, 12);
  }
  if (body.exactAddress !== undefined) {
    store.privateAddresses[id] = sanitizeText(body.exactAddress, 400);
  }

  existing.updatedAt = new Date().toISOString();
  store.publicProperties[idx] = existing;
  saveStore(store);

  res.json({ property: toAdminProperty(existing) });
});

app.delete('/api/admin/properties/:id', requireAdmin, (req, res) => {
  const id = sanitizeText(req.params.id, 32);
  const idx = store.publicProperties.findIndex((p) => p.id === id);
  if (idx < 0) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  store.publicProperties.splice(idx, 1);
  delete store.privateAddresses[id];
  delete store.likedBy[id];
  saveStore(store);
  res.json({ deleted: true, id });
});

app.post('/api/admin/upload', requireAdmin, (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    res.status(400).json({ error: 'Only JPG, PNG, and WebP images are supported.' });
    return;
  }
  const mime = match[1];
  const base64Data = match[2];
  const buffer = Buffer.from(base64Data, 'base64');
  if (buffer.length === 0 || buffer.length > 6 * 1024 * 1024) {
    res.status(400).json({ error: 'Image must be smaller than 6 MB.' });
    return;
  }
  const ext = detectImageExtension(buffer, mime);
  if (!ext) {
    res.status(400).json({ error: 'Uploaded file does not match a valid image format.' });
    return;
  }
  ensureDirectories();
  const filename = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, filename);
  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid upload path.' });
    return;
  }
  fs.writeFileSync(targetPath, buffer);
  res.status(201).json({ url: `/uploads/${filename}` });
});

app.put('/api/admin/config', requireAdmin, (req, res) => {
  const body = req.body || {};
  const next: SiteConfig = {
    ownerName: sanitizeText(body.ownerName, 100) || store.siteConfig.ownerName,
    phone: sanitizeText(body.phone, 32) || store.siteConfig.phone,
    whatsappDigits: normalizeWhatsapp(body.whatsappDigits || store.siteConfig.whatsappDigits),
    email: sanitizeText(body.email, 120) || store.siteConfig.email,
    officeAddress: sanitizeText(body.officeAddress, 240) || store.siteConfig.officeAddress,
    workingHours: sanitizeText(body.workingHours, 120) || store.siteConfig.workingHours,
    instagramUrl: isSafeExternalUrl(body.instagramUrl) ? sanitizeText(body.instagramUrl, 200) : store.siteConfig.instagramUrl,
    facebookUrl: isSafeExternalUrl(body.facebookUrl) ? sanitizeText(body.facebookUrl, 200) : store.siteConfig.facebookUrl,
    linkedinUrl: isSafeExternalUrl(body.linkedinUrl) ? sanitizeText(body.linkedinUrl, 200) : store.siteConfig.linkedinUrl,
  };
  store.siteConfig = next;
  saveStore(store);
  res.json({ siteConfig: store.siteConfig });
});

// Mount Vite middlewares in dev or serve built SPA in production
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ghar Shodh Real Estate running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
