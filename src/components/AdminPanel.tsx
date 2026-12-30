import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Heart,
  ImagePlus,
  Lock,
  LogOut,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AdminProperty, FurnishingType, ListingType, PropertyStatus, SiteConfig } from '../types';
import { formatInrPrice, formatSqft } from '../utils/format';
import { PropertyImage } from './PropertyImage';

interface AdminPanelProps {
  onBackToSite: () => void;
  onDataChanged: () => void;
}

interface PropertyFormState {
  id?: string;
  title: string;
  locality: string;
  city: string;
  priceInr: string;
  listingType: ListingType;
  bhk: string;
  areaSqft: string;
  furnishing: FurnishingType;
  status: PropertyStatus;
  description: string;
  exactAddress: string;
  images: string[];
  featured: boolean;
  hidden: boolean;
  isSample: boolean;
}

const EMPTY_FORM: PropertyFormState = {
  title: '',
  locality: '',
  city: 'Pune',
  priceInr: '',
  listingType: 'sale',
  bhk: '3',
  areaSqft: '',
  furnishing: 'Semi-Furnished',
  status: 'Available',
  description: '',
  exactAddress: '',
  images: [],
  featured: false,
  hidden: false,
  isSample: false,
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export function AdminPanel({ onBackToSite, onDataChanged }: AdminPanelProps) {
  // Auth token lives strictly in React memory (never persisted to localStorage)
  const [token, setToken] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [usesEnvPassword, setUsesEnvPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Admin workspace state
  const [activeTab, setActiveTab] = useState<'listings' | 'contact'>('listings');
  const [properties, setProperties] = useState<AdminProperty[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form / Edit state
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM);
  const [savingForm, setSavingForm] = useState(false);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);

  const authHeaders = useCallback(
    (activeToken: string) => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${activeToken}`,
    }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    async function checkStatus() {
      try {
        const res = await fetch('/api/admin/status');
        const data = await res.json();
        if (!cancelled) {
          setNeedsSetup(Boolean(data.needsSetup));
          setUsesEnvPassword(Boolean(data.usesEnvPassword));
        }
      } catch {
        if (!cancelled) setAuthError('Could not reach the server. Please try again.');
      } finally {
        if (!cancelled) setCheckingStatus(false);
      }
    }
    checkStatus();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAdminData = useCallback(
    async (activeToken: string) => {
      setLoadingData(true);
      setErrorMessage(null);
      try {
        const res = await fetch('/api/admin/properties', {
          headers: { Authorization: `Bearer ${activeToken}` },
        });
        if (res.status === 401) {
          setToken(null);
          setAuthError('Your session expired. Please sign in again.');
          return;
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load listings.');
        setProperties(Array.isArray(data.properties) ? data.properties : []);
        if (data.siteConfig) setSiteConfig(data.siteConfig);
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : 'Unable to load admin data.');
      } finally {
        setLoadingData(false);
      }
    },
    []
  );

  useEffect(() => {
    if (token) {
      loadAdminData(token);
    }
  }, [token, loadAdminData]);

  function flashStatus(msg: string) {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), 3200);
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    if (needsSetup) {
      if (passwordInput.length < 8) {
        setAuthError('Choose a password with at least 8 characters.');
        return;
      }
      if (passwordInput !== confirmPasswordInput) {
        setAuthError('Passwords do not match.');
        return;
      }
    }
    setAuthSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Sign-in failed.');
        return;
      }
      setNeedsSetup(false);
      setPasswordInput('');
      setConfirmPasswordInput('');
      setToken(data.token);
    } catch {
      setAuthError('Unable to reach server. Please try again.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleOpenAdd() {
    setForm(EMPTY_FORM);
    setImageUrlDraft('');
    setErrorMessage(null);
    setShowForm(true);
  }

  function handleOpenEdit(prop: AdminProperty) {
    setForm({
      id: prop.id,
      title: prop.title,
      locality: prop.locality,
      city: prop.city,
      priceInr: String(prop.priceInr),
      listingType: prop.listingType,
      bhk: String(prop.bhk),
      areaSqft: String(prop.areaSqft),
      furnishing: prop.furnishing,
      status: prop.status,
      description: prop.description,
      exactAddress: prop.exactAddress,
      images: [...prop.images],
      featured: prop.featured,
      hidden: prop.hidden,
      isSample: prop.isSample,
    });
    setImageUrlDraft('');
    setErrorMessage(null);
    setShowForm(true);
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    if (!token || !e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files);
    setUploadingPhotos(true);
    setErrorMessage(null);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
          throw new Error('Please upload JPG, PNG, or WebP images only.');
        }
        if (file.size > 6 * 1024 * 1024) {
          throw new Error(`"${file.name}" is larger than 6 MB.`);
        }
        const dataUrl = await readFileAsDataUrl(file);
        const res = await fetch('/api/admin/upload', {
          method: 'POST',
          headers: authHeaders(token),
          body: JSON.stringify({ dataUrl }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Image upload failed.');
        uploadedUrls.push(data.url);
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls].slice(0, 12) }));
      flashStatus(`${uploadedUrls.length} photo${uploadedUrls.length === 1 ? '' : 's'} uploaded.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) return;
    const valid =
      trimmed.startsWith('/uploads/') ||
      trimmed.startsWith('/src/assets/') ||
      trimmed.startsWith('/assets/') ||
      /^https?:\/\//i.test(trimmed);
    if (!valid) {
      setErrorMessage('Enter a valid http/https image link.');
      return;
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed].slice(0, 12) }));
    setImageUrlDraft('');
    setErrorMessage(null);
  }

  function moveImage(index: number, direction: -1 | 1) {
    setForm((prev) => {
      const next = [...prev.images];
      const target = index + direction;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, images: next };
    });
  }

  async function handleSaveProperty(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setSavingForm(true);
    setErrorMessage(null);
    try {
      const payload = {
        title: form.title.trim(),
        locality: form.locality.trim(),
        city: form.city.trim(),
        priceInr: Number(form.priceInr),
        listingType: form.listingType,
        bhk: Number(form.bhk),
        areaSqft: Number(form.areaSqft),
        furnishing: form.furnishing,
        status: form.status,
        description: form.description.trim(),
        exactAddress: form.exactAddress.trim(),
        images: form.images,
        featured: form.featured,
        hidden: form.hidden,
        isSample: form.isSample,
      };
      const isEdit = Boolean(form.id);
      const res = await fetch(
        isEdit ? `/api/admin/properties/${encodeURIComponent(form.id!)}` : '/api/admin/properties',
        {
          method: isEdit ? 'PUT' : 'POST',
          headers: authHeaders(token),
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save listing.');
      setShowForm(false);
      await loadAdminData(token);
      onDataChanged();
      flashStatus(isEdit ? 'Listing updated.' : 'New listing published.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingForm(false);
    }
  }

  async function handleQuickPatch(id: string, patch: Partial<AdminProperty>, message: string) {
    if (!token) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/properties/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed.');
      setProperties((prev) => prev.map((p) => (p.id === id ? data.property : p)));
      onDataChanged();
      flashStatus(message);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Update failed.');
    }
  }

  async function handleDelete(id: string) {
    if (!token) return;
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/admin/properties/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: authHeaders(token),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed.');
      setProperties((prev) => prev.filter((p) => p.id !== id));
      setConfirmDeleteId(null);
      onDataChanged();
      flashStatus('Listing deleted.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Delete failed.');
    }
  }

  async function handleSaveConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !siteConfig) return;
    setSavingConfig(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/admin/config', {
        method: 'PUT',
        headers: authHeaders(token),
        body: JSON.stringify(siteConfig),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save contact details.');
      setSiteConfig(data.siteConfig);
      onDataChanged();
      flashStatus('Contact details updated across the website.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSavingConfig(false);
    }
  }

  // --- LOGIN / FIRST-RUN SETUP VIEW ---
  if (!token) {
    return (
      <section className="mx-auto flex min-h-[72vh] max-w-md flex-col justify-center px-4 py-12">
        <button
          type="button"
          onClick={onBackToSite}
          className="mb-6 inline-flex min-h-[40px] w-fit items-center gap-2 text-sm font-semibold text-[#123526] hover:text-[#8A641F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Website
        </button>

        <div className="rounded-2xl border border-[#E5DEC9] bg-white p-7 sm:p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF7F0] text-[#123526]">
            <Lock className="h-5 w-5" strokeWidth={1.9} />
          </div>
          <h1 className="mt-4 font-serif text-2xl font-semibold text-[#123526]">
            {needsSetup ? 'Set Admin Password' : 'Admin Sign In'}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5852]">
            {needsSetup
              ? 'First-time setup: create a private password to manage listings and view protected exact addresses.'
              : 'Private dashboard for managing Ghar Shodh listings, photos, status, and likes.'}
          </p>

          {checkingStatus ? (
            <p className="mt-6 text-sm text-[#64706A]">Checking access…</p>
          ) : (
            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-xs font-semibold text-[#14221C]">
                  {needsSetup ? 'New Admin Password' : 'Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter your admin password'}
                  className="mt-1.5 h-11 w-full rounded-lg border border-[#D8CEB8] bg-[#FAF7F0]/50 px-3 text-sm text-[#14221C] focus:border-[#123526] focus:bg-white focus:outline-none"
                />
              </div>

              {needsSetup && (
                <div>
                  <label
                    htmlFor="admin-password-confirm"
                    className="block text-xs font-semibold text-[#14221C]"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-password-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter password"
                    className="mt-1.5 h-11 w-full rounded-lg border border-[#D8CEB8] bg-[#FAF7F0]/50 px-3 text-sm text-[#14221C] focus:border-[#123526] focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p role="alert" className="rounded-lg bg-[#FDF2F0] px-3 py-2 text-xs font-medium text-[#9E2A2B]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authSubmitting}
                className="min-h-[46px] w-full rounded-lg bg-[#123526] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0C261B] disabled:opacity-60"
              >
                {authSubmitting
                  ? 'Please wait…'
                  : needsSetup
                    ? 'Save Password & Enter Panel'
                    : 'Sign In'}
              </button>
            </form>
          )}

          <p className="mt-5 flex items-center gap-1.5 text-xs text-[#64706A]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1D6F47]" />
            <span>
              {usesEnvPassword
                ? 'Password managed via server environment.'
                : 'Exact property addresses never appear on the public website.'}
            </span>
          </p>
        </div>
      </section>
    );
  }

  // --- AUTHENTICATED DASHBOARD ---
  const totalLikes = properties.reduce((acc, p) => acc + p.likesCount, 0);
  const availableCount = properties.filter((p) => p.status === 'Available' && !p.hidden).length;
  const hiddenCount = properties.filter((p) => p.hidden).length;

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5DEC9] pb-5">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#123526]">Admin Panel</h1>
          <p className="mt-1 text-sm text-[#4B5852]">
            Manage listings, private addresses, photos, and likes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToSite}
            className="min-h-[42px] rounded-lg border border-[#DCD3BE] bg-white px-3.5 text-xs font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
          >
            View Website
          </button>
          <button
            type="button"
            onClick={() => {
              setToken(null);
              setProperties([]);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-[#DCD3BE] bg-white px-3.5 text-xs font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log Out
          </button>
        </div>
      </div>

      {/* Status & Error Banners */}
      {statusMessage && (
        <div
          role="status"
          className="mt-5 rounded-lg border border-[#1D6F47]/25 bg-[#EFF8F3] px-4 py-2.5 text-sm font-medium text-[#165938]"
        >
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-[#9E2A2B]/25 bg-[#FDF2F0] px-4 py-2.5 text-sm font-medium text-[#9E2A2B]"
        >
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage(null)} aria-label="Dismiss error">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* KPI Row */}
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
          <dt className="text-xs font-medium text-[#64706A]">Total Listings</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold text-[#123526] tabular-nums">
            {properties.length}
          </dd>
        </div>
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
          <dt className="text-xs font-medium text-[#64706A]">Live &amp; Available</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold text-[#1D6F47] tabular-nums">
            {availableCount}
          </dd>
        </div>
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
          <dt className="text-xs font-medium text-[#64706A]">Hidden</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold text-[#8A641F] tabular-nums">
            {hiddenCount}
          </dd>
        </div>
        <div className="rounded-xl border border-[#E5DEC9] bg-white p-4">
          <dt className="text-xs font-medium text-[#64706A]">Total Likes</dt>
          <dd className="mt-1 font-serif text-2xl font-semibold text-[#123526] tabular-nums">
            {totalLikes}
          </dd>
        </div>
      </dl>

      {/* Tabs + Add Button */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg bg-[#EAE3D2] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('listings')}
            className={`min-h-[38px] rounded-md px-4 text-xs font-semibold transition-colors ${
              activeTab === 'listings' ? 'bg-white text-[#123526] shadow-sm' : 'text-[#4B5852]'
            }`}
          >
            Properties
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`min-h-[38px] rounded-md px-4 text-xs font-semibold transition-colors ${
              activeTab === 'contact' ? 'bg-white text-[#123526] shadow-sm' : 'text-[#4B5852]'
            }`}
          >
            Contact Details
          </button>
        </div>

        {activeTab === 'listings' && !showForm && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#123526] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0C261B]"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            Add Property
          </button>
        )}
      </div>

      {/* Add / Edit Property Form */}
      {activeTab === 'listings' && showForm && (
        <form
          onSubmit={handleSaveProperty}
          className="mt-6 rounded-2xl border border-[#E5DEC9] bg-white p-5 sm:p-7"
        >
          <div className="flex items-center justify-between border-b border-[#EEE8D9] pb-4">
            <h2 className="font-serif text-2xl font-semibold text-[#123526]">
              {form.id ? `Edit ${form.id}` : 'Add New Property'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#4B5852] hover:bg-[#FAF7F0]"
              aria-label="Close form"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">Property Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Sunlit 3 BHK Corner Apartment"
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">
                Public Locality (shown on website)
              </label>
              <input
                type="text"
                required
                value={form.locality}
                onChange={(e) => setForm({ ...form, locality: e.target.value })}
                placeholder="e.g. Bandra West"
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">City</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="e.g. Pune or Mumbai"
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            {/* ADMIN-ONLY PRIVATE EXACT ADDRESS */}
            <div className="rounded-xl border border-[#D8B268]/50 bg-[#FAF7F0] p-4 sm:col-span-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#123526]">
                <Lock className="h-3.5 w-3.5 text-[#8A641F]" />
                Exact Property Address (Admin Only — Private)
              </label>
              <input
                type="text"
                value={form.exactAddress}
                onChange={(e) => setForm({ ...form, exactAddress: e.target.value })}
                placeholder="Flat number, building name, lane, landmark, PIN code"
                className="mt-2 h-11 w-full rounded-lg border border-[#D8CEB8] bg-white px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-[#64706A]">
                Stored in the protected admin section only. Never sent to the public website or API responses.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Listing Type</label>
              <select
                value={form.listingType}
                onChange={(e) => setForm({ ...form, listingType: e.target.value as ListingType })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] bg-white px-3 text-sm focus:border-[#123526] focus:outline-none"
              >
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">
                Price in ₹ (exact number)
              </label>
              <input
                type="number"
                required
                min={1}
                value={form.priceInr}
                onChange={(e) => setForm({ ...form, priceInr: e.target.value })}
                placeholder={form.listingType === 'rent' ? 'e.g. 55000' : 'e.g. 18500000'}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm tabular-nums focus:border-[#123526] focus:outline-none"
              />
              {Number(form.priceInr) > 0 && (
                <p className="mt-1 text-xs font-medium text-[#1D6F47] tabular-nums">
                  Shows as: {formatInrPrice(Number(form.priceInr), form.listingType)}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">BHK</label>
              <input
                type="number"
                required
                min={1}
                max={12}
                value={form.bhk}
                onChange={(e) => setForm({ ...form, bhk: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm tabular-nums focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Area (sq ft)</label>
              <input
                type="number"
                required
                min={100}
                value={form.areaSqft}
                onChange={(e) => setForm({ ...form, areaSqft: e.target.value })}
                placeholder="e.g. 1450"
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm tabular-nums focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Furnishing</label>
              <select
                value={form.furnishing}
                onChange={(e) => setForm({ ...form, furnishing: e.target.value as FurnishingType })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] bg-white px-3 text-sm focus:border-[#123526] focus:outline-none"
              >
                <option value="Unfurnished">Unfurnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Fully Furnished">Fully Furnished</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as PropertyStatus })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] bg-white px-3 text-sm focus:border-[#123526] focus:outline-none"
              >
                <option value="Available">Available</option>
                <option value="Sold">Sold</option>
                <option value="Rented">Rented</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">Short Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Highlight light, layout, amenities, parking, and surroundings (avoid writing exact flat/building address here)."
                className="mt-1 w-full rounded-lg border border-[#D8CEB8] p-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            {/* Multiple Photo Upload */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">
                Photos ({form.images.length} / 12)
              </label>

              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-[#123526]/30 bg-[#FAF7F0] px-4 text-xs font-semibold text-[#123526] hover:bg-[#F2ECE0]">
                  <ImagePlus className="h-4 w-4" />
                  {uploadingPhotos ? 'Uploading…' : 'Upload Photos'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileUpload}
                    disabled={uploadingPhotos}
                    className="sr-only"
                  />
                </label>

                <div className="flex min-w-[220px] flex-1 gap-2">
                  <input
                    type="url"
                    value={imageUrlDraft}
                    onChange={(e) => setImageUrlDraft(e.target.value)}
                    placeholder="Or paste https:// image URL"
                    className="h-11 flex-1 rounded-lg border border-[#D8CEB8] px-3 text-xs focus:border-[#123526] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    className="min-h-[44px] rounded-lg border border-[#D8CEB8] bg-white px-3 text-xs font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
                  >
                    Add
                  </button>
                </div>
              </div>

              {form.images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {form.images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="overflow-hidden rounded-lg border border-[#E5DEC9] bg-[#FAF7F0]"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden">
                        <PropertyImage src={url} alt={`Listing photo ${idx + 1}`} className="h-full w-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between px-2 py-1.5">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => moveImage(idx, -1)}
                            disabled={idx === 0}
                            className="rounded p-1 text-[#4B5852] hover:bg-white disabled:opacity-30"
                            aria-label="Move photo left"
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveImage(idx, 1)}
                            disabled={idx === form.images.length - 1}
                            className="rounded p-1 text-[#4B5852] hover:bg-white disabled:opacity-30"
                            aria-label="Move photo right"
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              images: prev.images.filter((_, i) => i !== idx),
                            }))
                          }
                          className="rounded p-1 text-[#9E2A2B] hover:bg-[#FDF2F0]"
                          aria-label="Remove photo"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-3 pt-1 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-[#14221C]">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 accent-[#123526]"
                />
                Feature on homepage
              </label>
              <label className="flex items-center gap-2 text-sm text-[#14221C]">
                <input
                  type="checkbox"
                  checked={form.hidden}
                  onChange={(e) => setForm({ ...form, hidden: e.target.checked })}
                  className="h-4 w-4 accent-[#123526]"
                />
                Hide from public site
              </label>
              <label className="flex items-center gap-2 text-sm text-[#14221C]">
                <input
                  type="checkbox"
                  checked={form.isSample}
                  onChange={(e) => setForm({ ...form, isSample: e.target.checked })}
                  className="h-4 w-4 accent-[#123526]"
                />
                Mark as sample listing
              </label>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#EEE8D9] pt-5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[44px] rounded-lg border border-[#D8CEB8] bg-white px-5 text-sm font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingForm || uploadingPhotos}
              className="min-h-[44px] rounded-lg bg-[#123526] px-6 text-sm font-semibold text-white hover:bg-[#0C261B] disabled:opacity-60"
            >
              {savingForm ? 'Saving…' : form.id ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      )}

      {/* Property Management List */}
      {activeTab === 'listings' && (
        <div className="mt-6 space-y-4">
          {loadingData ? (
            <p className="py-10 text-center text-sm text-[#64706A]">Loading listings…</p>
          ) : properties.length === 0 ? (
            <div className="rounded-2xl border border-[#E5DEC9] bg-white p-10 text-center">
              <p className="text-sm text-[#4B5852]">No properties added yet.</p>
            </div>
          ) : (
            properties.map((prop) => (
              <div
                key={prop.id}
                className={`rounded-xl border bg-white p-4 transition-colors ${
                  prop.hidden ? 'border-[#D8B268]/60 bg-[#FAF7F0]/70' : 'border-[#E5DEC9]'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-lg bg-[#123526] sm:h-24 sm:w-32">
                    <PropertyImage
                      src={prop.images[0]}
                      alt={prop.title}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#64706A] tabular-nums">
                          {prop.id} · {prop.listingType === 'sale' ? 'For Sale' : 'For Rent'}
                          {prop.isSample ? ' · Sample' : ''}
                          {prop.hidden ? ' · Hidden' : ''}
                        </p>
                        <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#123526]">
                          {prop.title}
                        </h3>
                        <p className="text-sm text-[#4B5852]">
                          {prop.locality}, {prop.city} · {prop.bhk} BHK · {formatSqft(prop.areaSqft)}
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-serif text-lg font-semibold text-[#123526] tabular-nums">
                          {formatInrPrice(prop.priceInr, prop.listingType)}
                        </p>
                        <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#4B5852] tabular-nums">
                          <Heart className="h-3.5 w-3.5 fill-[#9E2A2B] text-[#9E2A2B]" />
                          {prop.likesCount} likes
                        </p>
                      </div>
                    </div>

                    {/* Private exact address visible only here in admin */}
                    <p className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-[#FAF7F0] px-3 py-2 text-xs text-[#394842]">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8A641F]" />
                      <span>
                        <strong className="font-semibold">Private address:</strong>{' '}
                        {prop.exactAddress || 'Not added yet'}
                      </span>
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Change status for ${prop.title}`}
                        value={prop.status}
                        onChange={(e) =>
                          handleQuickPatch(
                            prop.id,
                            { status: e.target.value as PropertyStatus },
                            `Marked ${prop.id} as ${e.target.value}.`
                          )
                        }
                        className="h-10 rounded-lg border border-[#D8CEB8] bg-white px-2.5 text-xs font-semibold text-[#14221C] focus:border-[#123526] focus:outline-none"
                      >
                        <option value="Available">Available</option>
                        <option value="Sold">Sold</option>
                        <option value="Rented">Rented</option>
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          handleQuickPatch(
                            prop.id,
                            { hidden: !prop.hidden },
                            prop.hidden ? `${prop.id} is now visible publicly.` : `${prop.id} hidden from public website.`
                          )
                        }
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D8CEB8] bg-white px-3 text-xs font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
                      >
                        {prop.hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                        {prop.hidden ? 'Show' : 'Hide'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenEdit(prop)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#D8CEB8] bg-white px-3 text-xs font-semibold text-[#14221C] hover:bg-[#F2ECE0]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>

                      {confirmDeleteId === prop.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDelete(prop.id)}
                            className="h-10 rounded-lg bg-[#9E2A2B] px-3 text-xs font-semibold text-white hover:bg-[#7F2122]"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-10 rounded-lg border border-[#D8CEB8] bg-white px-2.5 text-xs font-semibold text-[#4B5852]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(prop.id)}
                          className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E5C9C6] bg-white px-3 text-xs font-semibold text-[#9E2A2B] hover:bg-[#FDF2F0]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Business Contact Details Editor */}
      {activeTab === 'contact' && siteConfig && (
        <form
          onSubmit={handleSaveConfig}
          className="mt-6 rounded-2xl border border-[#E5DEC9] bg-white p-5 sm:p-7"
        >
          <h2 className="font-serif text-2xl font-semibold text-[#123526]">
            Business &amp; WhatsApp Details
          </h2>
          <p className="mt-1 text-sm text-[#4B5852]">
            These details appear in the Contact &amp; Footer section and power every WhatsApp button on the website.
          </p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Your Name / Advisor</label>
              <input
                type="text"
                value={siteConfig.ownerName}
                onChange={(e) => setSiteConfig({ ...siteConfig, ownerName: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Display Phone Number</label>
              <input
                type="text"
                value={siteConfig.phone}
                onChange={(e) => setSiteConfig({ ...siteConfig, phone: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">
                WhatsApp Number (10 digits, without +91)
              </label>
              <input
                type="tel"
                value={siteConfig.whatsappDigits}
                onChange={(e) =>
                  setSiteConfig({ ...siteConfig, whatsappDigits: e.target.value.replace(/\D/g, '').slice(0, 10) })
                }
                placeholder="9876543210"
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm tabular-nums focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Email Address</label>
              <input
                type="email"
                value={siteConfig.email}
                onChange={(e) => setSiteConfig({ ...siteConfig, email: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">Office Address</label>
              <input
                type="text"
                value={siteConfig.officeAddress}
                onChange={(e) => setSiteConfig({ ...siteConfig, officeAddress: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">Working Hours</label>
              <input
                type="text"
                value={siteConfig.workingHours}
                onChange={(e) => setSiteConfig({ ...siteConfig, workingHours: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Instagram Link</label>
              <input
                type="url"
                value={siteConfig.instagramUrl}
                onChange={(e) => setSiteConfig({ ...siteConfig, instagramUrl: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#14221C]">Facebook Link</label>
              <input
                type="url"
                value={siteConfig.facebookUrl}
                onChange={(e) => setSiteConfig({ ...siteConfig, facebookUrl: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#14221C]">LinkedIn Link</label>
              <input
                type="url"
                value={siteConfig.linkedinUrl}
                onChange={(e) => setSiteConfig({ ...siteConfig, linkedinUrl: e.target.value })}
                className="mt-1 h-11 w-full rounded-lg border border-[#D8CEB8] px-3 text-sm focus:border-[#123526] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex justify-end border-t border-[#EEE8D9] pt-5">
            <button
              type="submit"
              disabled={savingConfig}
              className="min-h-[44px] rounded-lg bg-[#123526] px-6 text-sm font-semibold text-white hover:bg-[#0C261B] disabled:opacity-60"
            >
              {savingConfig ? 'Saving…' : 'Save Contact Details'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
