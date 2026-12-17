import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import type { Listing } from '../types/index';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { LISTING_CONDITIONS, LISTING_TYPES } from '../utils/marketplaceLogic';
import {
  CLASSIC_SPRING,
  ClassicCountUp,
  ClassicTextReveal,
  RevealBlock,
} from '../components/MotionPrimitives';
import {
  SketchBorderBox,
  SketchHighlighter,
  SketchPencilNib,
  SketchTapeStrip,
  SketchUnderline,
} from '../components/SketchPrimitives';
import { SearchBar } from '../components/SearchBar';
import { CategoryFilter } from '../components/CategoryFilter';
import { PriceFilter } from '../components/PriceFilter';
import { ProductGrid } from '../components/ProductGrid';
import { QuickEditListingModal } from '../components/QuickEditListingModal';
import { ErrorMessage } from '../components/ErrorMessage';

const TYPE_SEGMENTS = ['All', ...LISTING_TYPES] as const;

export function MarketplacePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [condition, setCondition] = useState(searchParams.get('condition') || 'All');
  const [listingType, setListingType] = useState(searchParams.get('type') || 'All');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const [listings, setListings] = useState<Listing[]>([]);
  const [quickEditTarget, setQuickEditTarget] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [demoSeeded, setDemoSeeded] = useState(true);
  const [error, setError] = useState('');

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getListings({
        search: search.trim(),
        category,
        condition,
        listingType,
        minPrice,
        maxPrice,
        sort,
        status: 'active',
      });
      setListings(res.listings);
      if (user && res.listings.length === 0) {
        const seeded = await api.hasSeededDemoListings();
        setDemoSeeded(seeded);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [search, category, condition, listingType, minPrice, maxPrice, sort, user]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleSeedSamples = async () => {
    if (!user) {
      navigate('/auth', { state: { from: '/marketplace' } });
      return;
    }
    setSeeding(true);
    try {
      const result = await api.seedSampleListings();
      setDemoSeeded(true);
      if (result.seeded) {
        showSuccess(`Loaded ${result.count} sample campus listings into Firestore!`);
        await fetchListings();
      } else {
        showSuccess('Sample campus listings were already loaded.');
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to load sample listings.');
    } finally {
      setSeeding(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategory('All');
    setCondition('All');
    setListingType('All');
    setMinPrice('');
    setMaxPrice('');
    setSort('newest');
    setSearchParams({});
  };

  const handleToggleFavourite = async (item: Listing) => {
    if (!user) {
      navigate('/auth', { state: { from: '/marketplace' } });
      return;
    }
    try {
      if (item.is_favourited) {
        await api.removeFavourite(item.id);
        setListings((prev) =>
          prev.map((l) => (l.id === item.id ? { ...l, is_favourited: false } : l)),
        );
        showSuccess('Removed from your favourites.');
      } else {
        await api.addFavourite(item.id);
        setListings((prev) =>
          prev.map((l) => (l.id === item.id ? { ...l, is_favourited: true } : l)),
        );
        showSuccess('Saved to your favourites.');
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update favourites.');
    }
  };

  const activeFilters: Array<{ key: string; label: string; clear: () => void }> = [];
  if (search.trim()) {
    activeFilters.push({
      key: 'search',
      label: `Search: "${search.trim()}"`,
      clear: () => setSearch(''),
    });
  }
  if (listingType !== 'All') {
    activeFilters.push({
      key: 'type',
      label: `Type: ${listingType === 'Donate' ? 'Free / Donate' : listingType}`,
      clear: () => setListingType('All'),
    });
  }
  if (category !== 'All') {
    activeFilters.push({
      key: 'category',
      label: `Category: ${category}`,
      clear: () => setCategory('All'),
    });
  }
  if (condition !== 'All') {
    activeFilters.push({
      key: 'condition',
      label: `Condition: ${condition}`,
      clear: () => setCondition('All'),
    });
  }
  if (minPrice.trim() || maxPrice.trim()) {
    activeFilters.push({
      key: 'price',
      label: `Price: ₹${minPrice.trim() || '0'}–${maxPrice.trim() ? `₹${maxPrice.trim()}` : 'Any'}`,
      clear: () => {
        setMinPrice('');
        setMaxPrice('');
      },
    });
  }

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-hand text-xl text-[#FF719C] font-bold">Catalog Folio · Explore</p>
          <ClassicTextReveal>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020] uppercase tracking-tight">
              <SketchHighlighter color="#76BFFF">
                <span className="relative inline-block">
                  Campus Marketplace
                  <SketchUnderline className="w-full h-2.5 -mt-0.5" color="#202020" delay={0.2} />
                </span>
              </SketchHighlighter>
            </h1>
          </ClassicTextReveal>
          <p className="text-sm text-[#555555] mt-1.5">
            Browse verified student gear to buy, exchange, rent, or claim for free.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs font-bold text-[#555555] whitespace-nowrap">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as 'newest' | 'price_asc' | 'price_desc')}
              className="h-10 px-3 rounded-xl glass-input text-sm font-medium text-[#202020] focus:outline-none"
            >
              <option value="newest">Newest first</option>
              <option value="price_asc">Lowest price</option>
              <option value="price_desc">Highest price</option>
            </select>
          </div>

          <Link
            to="/sell"
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl glass-button glass-tint-yellow text-[#202020] text-xs font-bold hover:bg-[#FF719C]/55 whitespace-nowrap liquid-sheen"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Sell Item</span>
          </Link>
        </div>
      </div>

      {/* Frosted Liquid Glass Filter Panel */}
      <RevealBlock className="relative">
        <SketchTapeStrip
          tint="#A78BFA"
          angle="-1.5deg"
          className="hidden sm:block absolute -top-2.5 left-8 z-20"
        />
        <SketchBorderBox variant={1} className="rounded-3xl" hoverAccent={false}>
          <section className="glass-panel liquid-iridescent-edge rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div
                role="group"
                aria-label="Quick listing type filter"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-white/50 border border-white/85 backdrop-blur-sm"
              >
                {TYPE_SEGMENTS.map((segment) => {
                  const active = listingType === segment;
                  const displayLabel =
                    segment === 'All'
                      ? 'All Modes'
                      : segment === 'Donate'
                        ? 'Free / Donate'
                        : segment;
                  return (
                    <button
                      key={segment}
                      type="button"
                      onClick={() => setListingType(segment)}
                      className={`relative px-3.5 py-2 min-h-[36px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                        active ? 'text-[#F8F5ED]' : 'text-[#555555] hover:text-[#202020]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="marketplace-type-pill"
                          transition={CLASSIC_SPRING}
                          className="absolute inset-0 rounded-xl glass-button-ink"
                        />
                      )}
                      <span className="relative z-10">{displayLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-6">
                <SearchBar value={search} onChange={setSearch} />
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="filter-type" className="block text-xs font-bold text-[#202020] mb-1.5">
                  Listing Type
                </label>
                <select
                  id="filter-type"
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl glass-input text-sm text-[#202020] focus:outline-none"
                >
                  <option value="All">All types</option>
                  {LISTING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t === 'Donate' ? 'Free / Donate' : t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label htmlFor="filter-condition" className="block text-xs font-bold text-[#202020] mb-1.5">
                  Condition
                </label>
                <select
                  id="filter-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="w-full h-12 px-3 rounded-xl glass-input text-sm text-[#202020] focus:outline-none"
                >
                  <option value="All">Any condition</option>
                  {LISTING_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-[#202020]/10 items-end">
              <div className="lg:col-span-8">
                <CategoryFilter selected={category} onChange={setCategory} />
              </div>
              <div className="lg:col-span-4">
                <PriceFilter
                  minPrice={minPrice}
                  maxPrice={maxPrice}
                  onMinChange={setMinPrice}
                  onMaxChange={setMaxPrice}
                />
              </div>
            </div>

            {activeFilters.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#202020]/10">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#555555]">
                  Active:
                </span>
                <AnimatePresence initial={false}>
                  {activeFilters.map((filter) => (
                    <motion.button
                      key={filter.key}
                      type="button"
                      layout
                      initial={{ opacity: 0, scale: 0.88 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      transition={CLASSIC_SPRING}
                      onClick={filter.clear}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[32px] rounded-xl glass-button glass-tint-yellow text-xs font-bold text-[#202020] hover:bg-[#FF719C]/55"
                    >
                      <span>{filter.label}</span>
                      <X className="w-3 h-3" />
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 text-xs text-[#555555]">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-bold text-[#202020]">
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>
                  <ClassicCountUp value={listings.length} /> active campus listings
                </span>
              </span>
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-bold text-[#202020] underline decoration-[#FF719C] decoration-2 underline-offset-4 transition-colors"
              >
                Clear all filters
              </button>
            </div>
          </section>
        </SketchBorderBox>
      </RevealBlock>

      <ErrorMessage message={error} onRetry={fetchListings} />

      {!loading && listings.length === 0 && activeFilters.length === 0 && user && !demoSeeded && (
        <SketchBorderBox variant={3} className="rounded-2xl">
          <div className="glass-tint-yellow rounded-2xl border border-white/85 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 paper-shadow">
            <div className="space-y-1">
              <h2 className="inline-flex items-center gap-2 font-display text-base font-extrabold text-[#202020]">
                <SketchPencilNib className="w-4 h-4 shrink-0" />
                <span>Your Firestore marketplace is ready</span>
              </h2>
              <p className="text-xs text-[#202020]/85">
                Load 6 editable starter campus items (calculators, textbooks, bicycle, desk lamp) or post your own listing directly.
              </p>
            </div>
            <button
              type="button"
              disabled={seeding}
              onClick={handleSeedSamples}
              className="px-4 py-2.5 min-h-[42px] rounded-xl glass-button-ink text-xs font-bold hover:bg-[#FF719C] hover:text-[#202020] disabled:opacity-60 whitespace-nowrap liquid-sheen shrink-0"
            >
              {seeding ? 'Loading into Firestore...' : 'Load 6 Sample Listings'}
            </button>
          </div>
        </SketchBorderBox>
      )}

      <ProductGrid
        listings={listings}
        loading={loading}
        emptyTitle={activeFilters.length > 0 ? 'No matching campus items found' : 'No campus listings yet'}
        emptyDescription={
          activeFilters.length > 0
            ? 'Try broadening your search terms, adjusting the price range, or clearing active filters.'
            : user
              ? 'Use "Load 6 Sample Listings" above or post your own college item to start.'
              : 'Sign in with Google to post your first listing or load starter campus items.'
        }
        onResetFilters={activeFilters.length > 0 ? handleResetFilters : undefined}
        onToggleFavourite={handleToggleFavourite}
        canEdit={(item) => Boolean(user && (user.id === item.seller_id || user.role === 'admin'))}
        onQuickEdit={(item) => setQuickEditTarget(item)}
      />

      {quickEditTarget && (
        <QuickEditListingModal
          listing={quickEditTarget}
          onClose={() => setQuickEditTarget(null)}
          onSaved={(updated) => {
            setListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
            showSuccess('Product picture and price updated.');
          }}
        />
      )}
    </div>
  );
}
