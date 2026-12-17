import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MOTION_VARIANTS, CLASSIC_SPRING, ScrollProgressBar } from './MotionPrimitives';
import { SketchLogoMark } from './SketchPrimitives';

const NAV_ACCENTS = ['#FF719C', '#76BFFF', '#FFD83D', '#78DCA0', '#A78BFA'] as const;

export function Navbar() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleCategoriesClick = (e: React.MouseEvent) => {
    setMobileOpen(false);
    if (location.pathname === '/') {
      e.preventDefault();
      document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/#categories');
    }
  };

  const navItems = [
    { to: '/', label: 'Home' },
    { to: '/marketplace', label: 'Explore' },
    { to: '/#categories', label: 'Categories', isCategories: true },
    { to: '/exchanges', label: 'Exchange' },
    { to: '/dashboard?tab=favourites', label: 'Favorites' },
  ];

  const isNavItemActive = (item: (typeof navItems)[number]) => {
    if (item.to === '/') return location.pathname === '/' && location.hash !== '#categories';
    if (item.isCategories) return location.pathname === '/' && location.hash === '#categories';
    if (item.to.startsWith('/dashboard?tab=favourites')) {
      return location.pathname === '/dashboard' && location.search.includes('favourites');
    }
    return location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
  };

  return (
    <header className="sticky top-0 z-40 px-3 sm:px-6 pt-3">
      <div
        className={`max-w-[1220px] mx-auto transition-all duration-300 rounded-2xl overflow-hidden ${
          scrolled ? 'glass-navbar-scrolled' : 'glass-navbar'
        }`}
      >
        <div className="px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Custom Liquid Glass × Sketchbook Brand Wordmark */}
          <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} transition={CLASSIC_SPRING}>
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-tight text-[#202020] whitespace-nowrap shrink-0 flex items-center gap-2.5 group"
            >
              <SketchLogoMark className="w-8 h-8 transition-transform duration-200 group-hover:-rotate-6" />
              <span>CampusLoop</span>
            </Link>
          </motion.div>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
            {navItems.map((item, idx) => {
              const active = isNavItemActive(item);
              const accent = NAV_ACCENTS[idx % NAV_ACCENTS.length];
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={item.isCategories ? handleCategoriesClick : undefined}
                  className={`group/nav relative py-1.5 text-sm whitespace-nowrap shrink-0 transition-colors duration-150 ${
                    active ? 'text-[#202020] font-bold' : 'text-[#555555] font-medium hover:text-[#202020]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className={`w-2 h-2 rounded-full border border-white/90 shadow-xs transition-transform duration-150 ${
                        active ? 'scale-100' : 'scale-0 group-hover/nav:scale-100'
                      }`}
                      style={{ backgroundColor: accent }}
                    />
                    <span>{item.label}</span>
                  </span>
                  {!active && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-0 right-0 -bottom-0.5 h-[2px] bg-[#202020]/25 origin-left scale-x-0 group-hover/nav:scale-x-100 transition-transform duration-200 rounded-full"
                    />
                  )}
                  {active && (
                    <motion.svg
                      layoutId="sketchbook-nav-underline"
                      transition={CLASSIC_SPRING}
                      viewBox="0 0 80 6"
                      preserveAspectRatio="none"
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-0.5 w-full h-[6px]"
                    >
                      <path
                        d="M1 3.5 C24 1.5, 52 4.5, 79 2.5"
                        fill="none"
                        stroke={accent}
                        strokeWidth="2.8"
                        strokeLinecap="round"
                      />
                    </motion.svg>
                  )}
                </NavLink>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <motion.div whileHover={{ y: -1.5 }} whileTap={{ scale: 0.97 }} transition={CLASSIC_SPRING}>
              <Link
                to={user ? '/dashboard' : '/auth'}
                className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-bold rounded-xl glass-button glass-tint-yellow text-[#202020] hover:bg-[#FFD83D]/55 whitespace-nowrap shrink-0 liquid-sheen"
              >
                {user ? user.full_name.split(' ')[0] : 'Sign In'}
              </Link>
            </motion.div>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-xl glass-button glass-tint-yellow text-[#202020]"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Multi-hue Liquid Glass Scroll Progress Bar */}
        <ScrollProgressBar />

        {/* Animated Frosted Glass Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              {...MOTION_VARIANTS.dropdown}
              className="md:hidden border-t border-white/75 bg-white/75 backdrop-blur-xl px-4 py-3.5 space-y-1 origin-top"
            >
              <NavLink
                to="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#FFD83D]/25 transition-colors"
              >
                Home
              </NavLink>
              <NavLink
                to="/marketplace"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#76BFFF]/25 transition-colors"
              >
                Explore
              </NavLink>
              <NavLink
                to="/#categories"
                onClick={handleCategoriesClick}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#78DCA0]/25 transition-colors"
              >
                Categories
              </NavLink>
              <NavLink
                to="/sell"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#FF719C]/22 transition-colors"
              >
                Sell Item
              </NavLink>
              <NavLink
                to="/exchanges"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#A78BFA]/22 transition-colors"
              >
                Exchange
              </NavLink>
              <NavLink
                to="/dashboard?tab=favourites"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#FFD83D]/25 transition-colors"
              >
                Favorites
              </NavLink>
              <NavLink
                to="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-semibold text-[#202020] hover:bg-[#76BFFF]/25 transition-colors"
              >
                Dashboard
              </NavLink>
              {user?.role === 'admin' && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center min-h-[44px] px-3.5 rounded-xl text-sm font-bold text-[#202020] bg-[#A78BFA]/20 hover:bg-[#A78BFA]/35 transition-colors"
                >
                  Admin Moderation
                </NavLink>
              )}
              <div className="pt-2 border-t border-[#202020]/10">
                <Link
                  to={user ? '/dashboard' : '/auth'}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center min-h-[44px] w-full px-4 rounded-xl glass-button-ink text-sm font-bold"
                >
                  {user ? `Profile (${user.full_name.split(' ')[0]})` : 'Sign In / Join CampusLoop'}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
