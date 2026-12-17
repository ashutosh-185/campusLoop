import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Leaf,
  MessageSquare,
  PackagePlus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import type { Listing } from '../types/index';
import { SearchBar } from '../components/SearchBar';
import { ProductGrid } from '../components/ProductGrid';
import { Hero3DShowcase } from '../components/Hero3DShowcase';
import { CAMPUS_3D_ITEMS, type Campus3DItemId } from '../three/campusModels';
import {
  CLASSIC_EASE,
  ClassicCountUp,
  ClassicHairline,
  ClassicMagnetic,
  ClassicStaggerGroup,
  ClassicStaggerItem,
  RevealBlock,
  ScrollParallaxLayer,
  SpotlightCard,
  WordRevealText,
  useGsapSpreadReveal,
} from '../components/MotionPrimitives';
import {
  SketchArrow,
  SketchBinderMargin,
  SketchBorderBox,
  SketchCategoryIcon,
  SketchCircleHighlight,
  SketchHighlighter,
  SketchPencilNib,
  SketchTapeStrip,
  SketchUnderline,
  type SketchCategorySlug,
} from '../components/SketchPrimitives';

const CATEGORY_CARDS: Array<{
  name: string;
  subtitle: string;
  slug: SketchCategorySlug;
  modelId: Campus3DItemId;
  accentHex: string;
  to: string;
}> = [
  {
    name: 'Headphones & Tech',
    subtitle: 'ANC audio, calculators & boards',
    slug: 'electronics',
    modelId: 'headphones',
    accentHex: '#76BFFF',
    to: `/marketplace?category=${encodeURIComponent('Calculators & Electronics')}`,
  },
  {
    name: 'Books & Notes',
    subtitle: 'Semester volumes & studio guides',
    slug: 'books',
    modelId: 'books',
    accentHex: '#FFD83D',
    to: `/marketplace?category=${encodeURIComponent('Textbooks & Notes')}`,
  },
  {
    name: 'Backpacks & Gear',
    subtitle: 'Studio packs, lab coats & hoodies',
    slug: 'fashion',
    modelId: 'backpack',
    accentHex: '#A78BFA',
    to: `/marketplace?category=${encodeURIComponent('Lab & Drawing Kits')}`,
  },
  {
    name: 'Watches & Desk',
    subtitle: 'Chronographs, lamps & desk kits',
    slug: 'accessories',
    modelId: 'watch',
    accentHex: '#FF719C',
    to: `/marketplace?category=${encodeURIComponent('Hostel & Study Gear')}`,
  },
  {
    name: 'Laptops & CAD',
    subtitle: 'Workstations, stands & displays',
    slug: 'furniture',
    modelId: 'laptop',
    accentHex: '#76BFFF',
    to: `/marketplace?category=${encodeURIComponent('Calculators & Electronics')}`,
  },
  {
    name: 'Sneakers & Sports',
    subtitle: 'Footwear, rackets & bicycles',
    slug: 'sports',
    modelId: 'sneakers',
    accentHex: '#78DCA0',
    to: `/marketplace?category=${encodeURIComponent('Sports & Instruments')}`,
  },
  {
    name: 'Drafting & Essentials',
    subtitle: 'Compasses, scale rulers & clips',
    slug: 'essentials',
    modelId: 'accessories',
    accentHex: '#A78BFA',
    to: '/marketplace',
  },
];

const DISCOVER_SHORTCUTS = [
  {
    title: 'Under ₹500 Deals',
    desc: 'Quick study books, lab aprons & desk gear.',
    to: '/marketplace?maxPrice=500',
    accent: '#FFD83D',
    tag: 'Budget Pick',
  },
  {
    title: 'Free & Donate Shelf',
    desc: 'Seniors passing down notes & kits for ₹0.',
    to: '/marketplace?type=Donate',
    accent: '#78DCA0',
    tag: 'Zero Cost',
  },
  {
    title: 'Short-Term Rentals',
    desc: 'Borrow calculators or drawing boards for one exam.',
    to: '/marketplace?type=Rent',
    accent: '#FF719C',
    tag: 'Semester Rent',
  },
  {
    title: 'Smart Barter Pool',
    desc: 'Swap unused textbooks directly for tools you need.',
    to: '/marketplace?type=Exchange',
    accent: '#A78BFA',
    tag: 'Direct Swap',
  },
];

const TRADE_MODES = [
  {
    title: 'Buy Smarter',
    badge: 'Save ~55%',
    accent: '#76BFFF',
    icon: ShoppingBag,
    copy: 'Skip inflated retail stores. Pick up verified equipment right from peers in neighboring hostels.',
    cta: 'Browse For Sale',
    to: '/marketplace?type=Sell',
  },
  {
    title: 'Sell & Rent',
    badge: 'Earn Fast',
    accent: '#FF719C',
    icon: PackagePlus,
    copy: 'Snap a photo, upload to the Living Sketchbook, and earn back semester costs in minutes.',
    cta: 'List an Item',
    to: '/sell',
  },
  {
    title: 'Exchange & Barter',
    badge: 'Zero Cash',
    accent: '#78DCA0',
    icon: ArrowLeftRight,
    copy: 'Propose an item-for-item swap or schedule a safe campus meetup with unlocked buyer–seller chat.',
    cta: 'Open Exchanges',
    to: '/exchanges',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    num: '01',
    title: 'Discover',
    caption: 'Explore interactive 3D campus categories and filter by buy, exchange, rent, or free donations.',
    note: 'Smart search & price caps',
    accent: '#FFD83D',
  },
  {
    num: '02',
    title: 'Connect',
    caption: 'Send an offer or barter proposal—instant private buyer–seller chat unlocks as soon as accepted.',
    note: 'Built-in campus messaging',
    accent: '#76BFFF',
  },
  {
    num: '03',
    title: 'Exchange',
    caption: 'Meet near your engineering block, library, or hostel lawn and mark the handoff complete.',
    note: 'Zero courier fees',
    accent: '#78DCA0',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const pageRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentListings, setRecentListings] = useState<Listing[]>([]);
  const [activeCount, setActiveCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [active3DId, setActive3DId] = useState<Campus3DItemId>('headphones');

  useGsapSpreadReveal(pageRef);

  const active3DMeta =
    CAMPUS_3D_ITEMS.find((item) => item.id === active3DId) || CAMPUS_3D_ITEMS[0];

  useEffect(() => {
    api
      .getListings({ sort: 'newest', status: 'active' })
      .then((res) => {
        setActiveCount(res.listings.length);
        setRecentListings(res.listings.slice(0, 6));
      })
      .catch(() => {
        setActiveCount(0);
        setRecentListings([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = () => {
    const q = searchQuery.trim();
    navigate(q ? `/marketplace?search=${encodeURIComponent(q)}` : '/marketplace');
  };

  return (
    <div ref={pageRef} className="space-y-16 sm:space-y-20 pb-8">
      {/* SECTION 1: LIQUID GLASS × LIVING 3D SKETCHBOOK HERO */}
      <section className="relative overflow-hidden border-b border-[#202020]/10 pt-5 pb-12 lg:pt-10 lg:pb-14">
        {/* Background drafting SVG markings */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 620"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
          preserveAspectRatio="xMidYMid slice"
        >
          <motion.path
            d="M40 70 L240 70 M75 40 L75 190"
            stroke="#555555"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.85, ease: CLASSIC_EASE }}
          />
          <motion.circle
            cx="1340"
            cy="95"
            r="44"
            fill="none"
            stroke="#FF719C"
            strokeWidth="1.4"
            strokeDasharray="5 5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1, delay: 0.15, ease: CLASSIC_EASE }}
          />
        </svg>

        <div className="relative max-w-[1220px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Typography + Search + CTAs */}
          <div className="lg:col-span-6 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.04, ease: CLASSIC_EASE }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-tint-yellow border border-white/90 text-[#202020] text-xs font-bold paper-shadow-sm backdrop-blur-md"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>LIQUID GLASS × LIVING 3D SKETCHBOOK</span>
            </motion.div>

            <h1 className="font-display text-[1.95rem] sm:text-5xl xl:text-[3.35rem] font-extrabold text-[#202020] tracking-tight leading-[1.04] uppercase text-balance">
              <WordRevealText text="YOUR CAMPUS." delay={0.08} stagger={0.055} />{' '}
              <span className="block">
                <WordRevealText text="YOUR WORLD." delay={0.2} stagger={0.055} />
              </span>
              <motion.span
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.54, delay: 0.3, ease: CLASSIC_EASE }}
                className="relative inline-block mt-1"
              >
                <SketchHighlighter color={active3DMeta.bgHex}>
                  YOUR MARKETPLACE.
                </SketchHighlighter>
                <SketchUnderline
                  className="w-full h-3.5 -mt-1"
                  color="#202020"
                  delay={0.42}
                />
              </motion.span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.26, ease: CLASSIC_EASE }}
              className="text-base sm:text-lg text-[#555555] max-w-xl leading-relaxed"
            >
              An architectural student notebook transformed into translucent Liquid Glass and interactive 3D—buy, sell, rent, and barter everything on campus.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.32, ease: CLASSIC_EASE }}
              className="max-w-xl pt-0.5"
            >
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={handleSearch}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.38, ease: CLASSIC_EASE }}
              className="flex flex-wrap items-center gap-3.5 pt-1"
            >
              <ClassicMagnetic strength={4}>
                <Link
                  to="/marketplace"
                  className="group inline-flex items-center gap-2 px-6 py-3.5 min-h-[46px] rounded-2xl glass-button-ink hover:bg-[#FF719C] hover:text-[#202020] text-sm font-bold whitespace-nowrap liquid-sheen"
                >
                  <span>Explore Marketplace</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </ClassicMagnetic>

              <ClassicMagnetic strength={3}>
                <Link
                  to="/sell"
                  className="inline-flex items-center justify-center px-6 py-3.5 min-h-[46px] rounded-2xl glass-button text-[#202020] text-sm font-bold hover:bg-[#FFD83D]/55 whitespace-nowrap liquid-sheen"
                >
                  List an Item
                </Link>
              </ClassicMagnetic>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45, delay: 0.44, ease: CLASSIC_EASE }}
              className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-1 text-xs text-[#555555]"
            >
              {activeCount > 0 && (
                <>
                  <span className="font-mono text-[#202020] font-bold">
                    <ClassicCountUp value={activeCount} /> active campus listings
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {[
                { label: 'Buy', type: 'Sell' },
                { label: 'Exchange', type: 'Exchange' },
                { label: 'Rent', type: 'Rent' },
                { label: 'Donate', type: 'Donate' },
              ].map((mode, idx, arr) => (
                <span key={mode.type} className="inline-flex items-center gap-3">
                  <Link
                    to={`/marketplace?type=${mode.type}`}
                    className="font-bold text-[#202020] hover:underline decoration-[#FF719C] decoration-2 underline-offset-4 transition-colors"
                  >
                    {mode.label}
                  </Link>
                  {idx < arr.length - 1 && <span aria-hidden="true">·</span>}
                </span>
              ))}
            </motion.div>
          </div>

          {/* Right Live Interactive 3D Campus Object Showcase */}
          <ScrollParallaxLayer offset={-14} className="lg:col-span-6 relative">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.64, delay: 0.14, ease: CLASSIC_EASE }}
              className="relative"
            >
              <SketchTapeStrip
                tint="#FFD83D"
                angle="-2deg"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
              />
              <Hero3DShowcase
                activeItem={active3DId}
                onSelectItem={(meta) => setActive3DId(meta.id)}
                heightClass="h-[400px] sm:h-[470px]"
              />

              <div className="hidden sm:flex items-center justify-end gap-2 mt-2.5 pr-2">
                <SketchArrow direction="arc-right" className="w-16 h-6" color="#202020" delay={0.35} />
                <span className="font-hand text-lg text-[#202020]">
                  drag to spin · click object or tabs to morph 3D gear
                </span>
              </div>
            </motion.div>
          </ScrollParallaxLayer>
        </div>

        {/* Scroll Anchor */}
        <div className="max-w-[1220px] mx-auto px-4 sm:px-6 pt-5 flex items-center justify-center sm:justify-start">
          <a
            href="#featured"
            className="inline-flex items-center gap-2.5 text-xs font-semibold text-[#555555] hover:text-[#202020] transition-colors group"
          >
            <motion.span
              animate={{ y: [0, 4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              className="w-8 h-8 rounded-full glass-button glass-tint-yellow text-[#202020] flex items-center justify-center"
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </motion.span>
            <span className="font-hand text-lg text-[#202020]">
              Scroll to explore the frosted studio
            </span>
          </a>
        </div>
      </section>

      {/* SECTION 2: FEATURED PRODUCTS */}
      <section id="featured" data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6 space-y-6 scroll-mt-24">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-hand text-xl text-[#FF719C] font-bold">Chapter 01 · Fresh Off Campus</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
              <WordRevealText text="Featured Campus Products" inView />
            </h2>
            <p className="text-sm text-[#555555]">
              Live glass-framed listings pinned from student studios—ready to buy, rent, barter, or claim free.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl glass-button glass-tint-yellow text-xs font-bold text-[#202020] hover:bg-[#76BFFF]/50 whitespace-nowrap self-start sm:self-auto liquid-sheen"
          >
            <span>View full catalog</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </RevealBlock>

        <ProductGrid
          listings={recentListings}
          loading={loading}
          emptyTitle="Your 3D glass shelf is ready"
          emptyDescription="Sign in with Google and open Marketplace to explore starter campus gear or publish your own listing."
        />
      </section>

      <div className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <ClassicHairline />
      </div>

      {/* SECTION 3: PRODUCT CATEGORIES */}
      <section id="categories" data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6 space-y-8 scroll-mt-24">
        <RevealBlock className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="font-hand text-xl text-[#555555] font-bold">Chapter 02 · Interactive Index</p>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
              <WordRevealText text="Product Categories" inView />
            </h2>
            <p className="text-sm text-[#555555]">
              Jump straight to filtered student gear, or hover a shelf to preview its 3D item in the hero stage.
            </p>
          </div>
          <Link
            to="/marketplace"
            className="text-sm font-bold text-[#202020] underline decoration-[#A78BFA] decoration-2 underline-offset-4 whitespace-nowrap"
          >
            Explore all categories
          </Link>
        </RevealBlock>

        <ClassicStaggerGroup className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {CATEGORY_CARDS.map((cat, idx) => (
            <ClassicStaggerItem
              key={cat.name}
              className={idx === 6 ? 'sm:col-span-2 lg:col-span-2' : ''}
            >
              <SpotlightCard className="rounded-2xl h-full" hoverLift={-4}>
                <SketchBorderBox
                  variant={idx}
                  className={`rounded-2xl h-full transition-transform duration-300 ${
                    idx % 2 === 0 ? 'hover:-rotate-[0.4deg]' : 'hover:rotate-[0.4deg]'
                  }`}
                >
                  <Link
                    to={cat.to}
                    onMouseEnter={() => setActive3DId(cat.modelId)}
                    className="group glass-card liquid-sheen rounded-2xl p-4 min-h-[86px] flex items-center justify-between gap-3 h-full"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl border border-white/85 text-[#202020] flex items-center justify-center shrink-0 shadow-xs group-hover:-rotate-6 transition-transform duration-200 backdrop-blur-sm"
                        style={{ backgroundColor: `${cat.accentHex}b3` }}
                      >
                        <SketchCategoryIcon slug={cat.slug} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] leading-snug font-extrabold text-[#202020]">
                          {cat.name}
                        </h3>
                        <p className="text-xs leading-snug text-[#555555]">{cat.subtitle}</p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#202020] shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
                  </Link>
                </SketchBorderBox>
              </SpotlightCard>
            </ClassicStaggerItem>
          ))}
        </ClassicStaggerGroup>
      </section>

      {/* SECTION 4: DISCOVER MARKETPLACE (FROSTED BLUE GLASS SPREAD) */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl glass-tint-blue border border-white/85 liquid-iridescent-edge p-7 sm:p-10 paper-shadow-ink">
          <SketchTapeStrip tint="#FF719C" angle="2deg" className="absolute -top-2.5 right-10 z-20" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-block px-3 py-1 rounded-xl glass-panel font-mono text-xs font-bold uppercase text-[#202020]">
                Chapter 03 · Discover Marketplace
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020] leading-tight">
                Curated Campus Finds at Student Speed
              </h2>
              <p className="text-sm sm:text-base text-[#202020]/85 leading-relaxed">
                Skip endless group chats. Jump straight into filtered frosted shelves organized by budget, borrow window, or zero-cash barter.
              </p>
              <div className="pt-1 flex items-center gap-3">
                <Link
                  to="/marketplace"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020] text-sm font-bold liquid-sheen"
                >
                  <span>Open Smart Catalog</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {DISCOVER_SHORTCUTS.map((card) => (
                <SpotlightCard key={card.title} className="rounded-2xl h-full" hoverLift={-4} maxTilt={2.4}>
                  <Link
                    to={card.to}
                    className="group h-full glass-card liquid-sheen rounded-2xl p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase border border-white/85 rounded-lg text-[#202020]"
                        style={{ backgroundColor: `${card.accent}b8` }}
                      >
                        {card.tag}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#202020] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-extrabold text-[#202020]">
                        {card.title}
                      </h3>
                      <p className="text-xs text-[#555555] mt-1 leading-relaxed">{card.desc}</p>
                    </div>
                  </Link>
                </SpotlightCard>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: BUY, SELL AND EXCHANGE (FROSTED YELLOW GLASS SPREAD) */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl glass-tint-yellow border border-white/85 liquid-iridescent-edge p-7 sm:p-10 paper-shadow-ink space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5">
              <p className="font-hand text-xl text-[#202020] font-bold">Chapter 04 · Three Ways To Loop</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
                Buy, Sell &amp; Exchange
              </h2>
            </div>
            <p className="text-sm text-[#202020]/85 max-w-md">
              Every listing speaks your semester&apos;s workflow—whether you want instant cash, rental income, or a fair barter trade.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TRADE_MODES.map((mode) => {
              const Icon = mode.icon;
              return (
                <SpotlightCard key={mode.title} className="rounded-2xl h-full" hoverLift={-4} maxTilt={2.4}>
                  <div className="h-full glass-card liquid-sheen rounded-2xl p-6 flex flex-col justify-between gap-5">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div
                          className="w-11 h-11 rounded-xl border border-white/85 flex items-center justify-center text-[#202020] shadow-xs"
                          style={{ backgroundColor: `${mode.accent}bd` }}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="font-hand text-base font-bold text-[#202020] px-2.5 py-0.5 rounded-lg glass-panel">
                          {mode.badge}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-[#202020]">
                        {mode.title}
                      </h3>
                      <p className="text-sm text-[#555555] leading-relaxed">{mode.copy}</p>
                    </div>

                    <Link
                      to={mode.to}
                      className="inline-flex items-center justify-between px-4 py-2.5 rounded-xl glass-button-ink hover:bg-[#A78BFA] hover:text-[#202020] text-xs font-bold liquid-sheen"
                    >
                      <span>{mode.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 6: HOW CAMPUSLOOP WORKS */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6 space-y-8">
        <RevealBlock className="text-center max-w-2xl mx-auto space-y-2">
          <p className="font-hand text-xl text-[#FF719C] font-bold">Chapter 05 · Workflow Schematic</p>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
            <WordRevealText text="How CampusLoop Works" inView />
          </h2>
          <p className="text-sm text-[#555555]">
            Three clear steps crafted around real student schedules—zero middlemen, zero courier fees.
          </p>
        </RevealBlock>

        <div className="grid grid-cols-1 lg:grid-cols-11 gap-5 items-center">
          {HOW_IT_WORKS_STEPS.map((step, idx) => (
            <div key={step.num} className="contents">
              <RevealBlock delay={idx * 0.08} className="lg:col-span-3 h-full relative">
                <SketchTapeStrip
                  tint={step.accent}
                  angle={idx % 2 === 0 ? '-1.5deg' : '1.5deg'}
                  className="absolute -top-2.5 left-6 z-20 w-14 h-4"
                />
                <SpotlightCard className="rounded-2xl h-full" hoverLift={-4} maxTilt={2.2}>
                  <SketchBorderBox variant={idx + 1} className="rounded-2xl h-full">
                    <div className="glass-card liquid-sheen rounded-2xl p-6 space-y-4 h-full flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <SketchCircleHighlight
                            color="#202020"
                            className="font-mono text-base font-extrabold text-[#202020]"
                          >
                            {step.num}
                          </SketchCircleHighlight>
                          <span
                            className="px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase border border-white/85 rounded-lg text-[#202020]"
                            style={{ backgroundColor: `${step.accent}bd` }}
                          >
                            Step {idx + 1}
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-extrabold text-[#202020]">
                          {step.title}
                        </h3>
                        <p className="text-sm text-[#555555] leading-relaxed">{step.caption}</p>
                      </div>
                      <p className="font-hand text-lg text-[#202020] pt-2 border-t border-[#202020]/10">
                        {step.note}
                      </p>
                    </div>
                  </SketchBorderBox>
                </SpotlightCard>
              </RevealBlock>

              {idx < HOW_IT_WORKS_STEPS.length - 1 && (
                <>
                  <div className="hidden lg:flex lg:col-span-1 items-center justify-center">
                    <SketchArrow direction="right" className="w-16 h-8" color="#202020" delay={0.18 + idx * 0.12} />
                  </div>
                  <div className="flex lg:hidden justify-center py-1">
                    <SketchArrow direction="down" className="w-7 h-10" color="#202020" delay={0.15 + idx * 0.1} />
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 7: STUDENT COMMUNITY (FROSTED BINDER SPREAD + PURPLE TRUST BOARD) */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <SketchBorderBox variant={0} className="rounded-3xl">
          <div className="sketchbook-vellum rounded-3xl border border-white/85 paper-shadow-ink liquid-iridescent-edge flex overflow-hidden">
            <SketchBinderMargin />

            <div className="flex-1 p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <span className="inline-block px-3 py-1 rounded-xl glass-tint-purple border border-white/85 font-mono text-xs font-bold uppercase text-[#202020]">
                  Chapter 06 · Student Community
                </span>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020] text-balance">
                  Verified Student Identities &amp; Deal Chat
                </h2>
                <p className="text-sm sm:text-base text-[#555555] leading-relaxed max-w-2xl">
                  See department, study year, and campus email verification before starting a trade. When a seller accepts your request, a private two-way chat opens instantly.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                  <div className="glass-card rounded-2xl p-4 space-y-1.5">
                    <Users className="w-4 h-4 text-[#A78BFA] stroke-[2.4]" />
                    <h3 className="font-display text-sm font-extrabold text-[#202020]">
                      Peer Profiles
                    </h3>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      Department, year, and college details built into every student profile.
                    </p>
                  </div>
                  <div className="glass-card rounded-2xl p-4 space-y-1.5">
                    <MessageSquare className="w-4 h-4 text-[#FF719C] stroke-[2.4]" />
                    <h3 className="font-display text-sm font-extrabold text-[#202020]">
                      Accept-to-Chat Flow
                    </h3>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      Keep DMs spam-free until both buyer and seller accept a handshake.
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 relative">
                <SketchTapeStrip tint="#A78BFA" angle="2deg" className="absolute -top-2.5 right-6 z-20" />
                <div className="glass-tint-purple rounded-2xl border border-white/85 p-6 paper-shadow space-y-4">
                  <div className="flex items-center justify-between border-b border-[#202020]/15 pb-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#202020]">
                      <SketchPencilNib className="w-3.5 h-3.5" />
                      <span>CAMPUS TRUST BOARD</span>
                    </span>
                    <ShieldCheck className="w-5 h-5 text-[#202020]" />
                  </div>
                  <p className="font-display text-lg font-extrabold text-[#202020] leading-snug">
                    Open to personal &amp; college Google accounts with real-time Firestore sync.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to="/exchanges"
                      className="px-4 py-2.5 rounded-xl glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020] text-xs font-bold"
                    >
                      Open Deal Desk
                    </Link>
                    <Link
                      to="/dashboard"
                      className="px-4 py-2.5 rounded-xl glass-button text-[#202020] text-xs font-bold hover:bg-[#78DCA0]/60"
                    >
                      Student Dashboard
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </SketchBorderBox>
      </section>

      {/* SECTION 8: SUSTAINABILITY (FROSTED GREEN GLASS SPREAD) */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl glass-tint-green border border-white/85 liquid-iridescent-edge p-7 sm:p-10 paper-shadow-ink">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-xl glass-panel font-mono text-xs font-bold uppercase text-[#202020]">
                <Leaf className="w-3.5 h-3.5" />
                <span>Chapter 07 · Circular Campus Sustainability</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020] text-balance">
                Keep Gear Moving Across Semesters—Not Dorm Trash Bins
              </h2>
              <p className="text-sm sm:text-base text-[#202020]/85 leading-relaxed max-w-2xl">
                Calculators, lab coats, bicycles, and textbooks outlast any four-year degree. CampusLoop turns end-of-semester move-outs into affordable hand-me-downs and eco-friendly swaps.
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-4">
              <div className="glass-card rounded-2xl p-5">
                <RefreshCw className="w-5 h-5 text-[#202020] mb-2" />
                <p className="font-display text-2xl font-extrabold text-[#202020] tabular-nums">50%+</p>
                <p className="text-xs text-[#555555] mt-1">Typical student savings vs buying brand new gear</p>
              </div>
              <div className="glass-card rounded-2xl p-5">
                <Leaf className="w-5 h-5 text-[#202020] mb-2" />
                <p className="font-display text-2xl font-extrabold text-[#202020] tabular-nums">0 km</p>
                <p className="text-xs text-[#555555] mt-1">Packaging &amp; delivery mileage on campus handoffs</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 9: FINAL CALL TO ACTION (FROSTED PINK GLASS SPREAD) */}
      <section data-gsap-spread className="max-w-[1220px] mx-auto px-4 sm:px-6">
        <div className="relative rounded-3xl glass-tint-pink border border-white/85 liquid-iridescent-edge p-8 sm:p-12 paper-shadow-ink text-center space-y-6">
          <SketchTapeStrip tint="#FFD83D" angle="-2deg" className="absolute -top-2.5 left-10" />
          <SketchTapeStrip tint="#76BFFF" angle="2.5deg" className="absolute -top-2.5 right-10" />

          <p className="font-hand text-2xl text-[#202020] font-bold">
            Chapter 08 · Ready to Join the Loop?
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold text-[#202020] tracking-tight uppercase max-w-3xl mx-auto leading-[1.06]">
            TURN YOUR DESK CLUTTER INTO NEXT SEMESTER&apos;S BUDGET.
          </h2>
          <p className="text-sm sm:text-base text-[#202020]/90 max-w-xl mx-auto">
            List an engineering textbook, headphones, sneakers, or watch in under two minutes—or explore verified student deals today.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <ClassicMagnetic strength={4}>
              <Link
                to="/marketplace"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020] text-sm font-bold liquid-sheen"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </ClassicMagnetic>
            <ClassicMagnetic strength={3}>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl glass-button text-[#202020] text-sm font-bold hover:bg-[#76BFFF]/55 liquid-sheen"
              >
                <span>Sign In / Post Item</span>
              </Link>
            </ClassicMagnetic>
          </div>
        </div>
      </section>
    </div>
  );
}
