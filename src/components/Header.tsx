import { useState } from 'react';
import { Home, Menu, X } from 'lucide-react';

export type AppView = 'home' | 'saved' | 'detail' | 'admin';

interface HeaderProps {
  currentView: AppView;
  savedCount: number;
  isDarkHero: boolean;
  onNavigate: (view: AppView, sectionId?: string) => void;
}

export function Header({ currentView, savedCount, isDarkHero, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{ label: string; view: AppView; sectionId?: string }> = [
    { label: 'Home', view: 'home', sectionId: 'top' },
    { label: 'Properties', view: 'home', sectionId: 'properties' },
    { label: savedCount > 0 ? `Saved (${savedCount})` : 'Saved', view: 'saved' },
    { label: 'About', view: 'home', sectionId: 'about' },
    { label: 'Contact', view: 'home', sectionId: 'contact' },
  ];

  function handleNav(view: AppView, sectionId?: string) {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  }

  return (
    <header
      className={`sticky top-0 z-40 transition-colors duration-200 ${
        isDarkHero
          ? 'border-b border-white/10 bg-[#123526]/95 text-[#FAF7F0] backdrop-blur-md'
          : 'border-b border-[#E5DEC9] bg-[#FAF7F0]/95 text-[#14221C] backdrop-blur-md'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line text logo with small house icon */}
        <button
          type="button"
          onClick={() => handleNav('home', 'top')}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-serif text-xl font-semibold tracking-tight"
          aria-label="Ghar Shodh Home"
        >
          <Home
            className={`h-5 w-5 shrink-0 ${isDarkHero ? 'text-[#D8B268]' : 'text-[#8A641F]'}`}
            strokeWidth={2}
          />
          <span>Ghar Shodh</span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {navItems.map((item) => {
            const active =
              (item.view === 'saved' && currentView === 'saved') ||
              (item.view === 'home' && item.sectionId === 'top' && currentView === 'home');
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.view, item.sectionId)}
                className={`shrink-0 whitespace-nowrap border-b pb-0.5 text-sm font-medium transition-colors ${
                  isDarkHero
                    ? active
                      ? 'border-[#D8B268] text-white'
                      : 'border-transparent text-[#FAF7F0]/85 hover:border-[#D8B268]/60 hover:text-white'
                    : active
                      ? 'border-[#123526] text-[#123526]'
                      : 'border-transparent text-[#4B5852] hover:border-[#123526]/40 hover:text-[#123526]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`hidden min-h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors sm:inline-flex ${
              isDarkHero
                ? 'border border-white/30 bg-white/10 text-white hover:bg-white/20'
                : currentView === 'admin'
                  ? 'bg-[#123526] text-[#FAF7F0]'
                  : 'border border-[#123526]/25 bg-white text-[#123526] hover:bg-[#F2ECE0]'
            }`}
          >
            {currentView === 'admin' ? 'Admin Panel' : 'Admin Login'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className={`inline-flex h-11 w-11 items-center justify-center rounded-lg md:hidden ${
              isDarkHero ? 'text-[#FAF7F0] hover:bg-white/10' : 'text-[#123526] hover:bg-[#F2ECE0]'
            }`}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div
          className={`border-t px-4 py-4 md:hidden ${
            isDarkHero
              ? 'border-white/10 bg-[#0C261B] text-[#FAF7F0]'
              : 'border-[#E5DEC9] bg-[#FAF7F0] text-[#14221C]'
          }`}
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNav(item.view, item.sectionId)}
                className={`min-h-[44px] w-full rounded-lg px-3 text-left text-sm font-medium transition-colors ${
                  isDarkHero ? 'hover:bg-white/10' : 'hover:bg-[#F2ECE0]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleNav('admin')}
              className={`mt-2 min-h-[44px] w-full rounded-lg px-3 text-left text-sm font-semibold transition-colors ${
                isDarkHero
                  ? 'border border-white/25 bg-white/10 text-white'
                  : 'bg-[#123526] text-[#FAF7F0]'
              }`}
            >
              Admin Login
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
