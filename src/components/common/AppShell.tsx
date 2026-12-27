import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, History, Home, PlusCircle, Trophy, User } from 'lucide-react';
import { AppLogo } from './AppLogo';
import tivroLogo from '../../assets/images/tivro_scorebook_logo_1798339223423.jpg';

interface AppShellProps {
  title?: string;
  backTo?: string;
  hideBottomNav?: boolean;
  children: React.ReactNode;
  maxWidthClass?: string;
  headerAction?: React.ReactNode;
}

const navItems = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'New Match', to: '/tournaments/new', icon: PlusCircle },
  { label: 'History', to: '/history', icon: History },
  { label: 'Profile', to: '/profile', icon: User },
];

export function AppShell({
  title,
  backTo,
  hideBottomNav = false,
  children,
  maxWidthClass = 'max-w-6xl',
  headerAction,
}: AppShellProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  return (
    <div className="min-h-dvh flex flex-col bg-[#0B1220] text-[#F1F5F9] relative isolate">
      {/* Subtle App-Wide Brand Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden"
      >
        <img
          src={tivroLogo}
          alt=""
          className="w-[150px] sm:w-[190px] md:w-[220px] max-w-[45vw] aspect-square object-contain opacity-[0.03] mix-blend-lighten"
          draggable={false}
        />
      </div>

      {/* Sticky Top Bar (compact 56px) */}
      <header className="sticky top-0 z-30 h-14 bg-[#0B1220]/95 backdrop-blur-md border-b border-[#1E2E4A]">
        <div
          className={`${maxWidthClass} mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4`}
        >
          {/* Left Zone */}
          <div className="flex items-center gap-3 min-w-0">
            {backTo ? (
              <button
                type="button"
                onClick={() => navigate(backTo)}
                className="min-h-[40px] min-w-[40px] -ml-2 flex items-center justify-center rounded-lg text-[#CBD5E1] hover:text-white hover:bg-[#131E33] transition-colors shrink-0"
                aria-label="Go back"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
            ) : (
              <Link to="/" className="shrink-0 flex items-center">
                <AppLogo className="h-9 w-9 rounded-lg border border-[#FACC15]/35" />
              </Link>
            )}
            <Link
              to="/"
              className="font-brand text-xl sm:text-2xl font-extrabold tracking-tight text-white truncate whitespace-nowrap"
            >
              {title ? (
                title
              ) : (
                <>
                  <span className="text-[#FACC15]">TIVRO</span>{' '}
                  <span className="text-white">Scorebook</span>
                </>
              )}
            </Link>
          </div>

          {/* Center Zone: Desktop Navigation */}
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 transition-colors ${
                location.pathname === '/'
                  ? 'text-[#4ADE80]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Home
            </Link>
            <Link
              to="/tournaments/new"
              className={`whitespace-nowrap shrink-0 transition-colors ${
                location.pathname.startsWith('/tournaments/new')
                  ? 'text-[#4ADE80]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Tournaments
            </Link>
            <Link
              to="/history"
              className={`whitespace-nowrap shrink-0 transition-colors ${
                location.pathname.startsWith('/history')
                  ? 'text-[#4ADE80]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              History
            </Link>
            <Link
              to="/profile"
              className={`whitespace-nowrap shrink-0 transition-colors ${
                location.pathname.startsWith('/profile')
                  ? 'text-[#4ADE80]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Profile
            </Link>
          </nav>

          {/* Right Zone: Single Action */}
          <div className="flex items-center shrink-0">
            {headerAction ?? (
              <Link
                to="/tournaments/new"
                className="hidden md:inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <Trophy className="h-4 w-4" />
                <span>New Tournament</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 py-4 sm:py-6 ${
          hideBottomNav ? 'pb-6' : 'pb-24 md:pb-10'
        }`}
      >
        {children}
      </main>

      {/* Mobile Bottom Navigation */}
      {!hideBottomNav && (
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0F182A]/95 backdrop-blur-md border-t border-[#1E2E4A] pb-safe"
        >
          <div className="grid grid-cols-4 h-14">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                    active ? 'text-[#4ADE80]' : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span className="truncate whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
