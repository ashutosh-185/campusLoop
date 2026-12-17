import { motion } from 'motion/react';
import { SearchX } from 'lucide-react';
import type { Listing } from '../types/index';
import { CLASSIC_EASE } from './MotionPrimitives';
import { SketchBorderBox, SketchPencilNib, SketchTapeStrip } from './SketchPrimitives';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  listings: Listing[];
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onResetFilters?: () => void;
  onToggleFavourite?: (listing: Listing) => void;
  canEdit?: (listing: Listing) => boolean;
  onQuickEdit?: (listing: Listing) => void;
}

export function ProductGrid({
  listings,
  loading = false,
  emptyTitle = 'No matching campus items found',
  emptyDescription = 'Try broadening your search terms, adjusting the price range, or clearing active filters.',
  onResetFilters,
  onToggleFavourite,
  canEdit,
  onQuickEdit,
}: ProductGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="glass-card rounded-2xl overflow-hidden"
          >
            <div className="aspect-4/3 bg-white/40 campus-shimmer" />
            <div className="p-5 space-y-3">
              <div className="h-3 bg-white/60 rounded-lg w-2/3 campus-shimmer" />
              <div className="h-5 bg-white/60 rounded-lg w-5/6 campus-shimmer" />
              <div className="pt-3 border-t border-[#202020]/10 flex justify-between">
                <div className="h-5 bg-white/60 rounded-lg w-20 campus-shimmer" />
                <div className="h-8 bg-white/60 rounded-xl w-24 campus-shimmer" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.34, ease: CLASSIC_EASE }}
        className="max-w-xl mx-auto my-8"
      >
        <SketchBorderBox variant={2} className="rounded-3xl">
          <div className="relative glass-panel rounded-3xl p-9 sm:p-10 text-center space-y-3 liquid-iridescent-edge">
            <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
              <SketchTapeStrip tint="#FF719C" angle="1.5deg" />
            </div>
            <div className="w-12 h-12 rounded-2xl glass-tint-yellow border border-white/85 text-[#202020] flex items-center justify-center mx-auto">
              <SearchX className="w-5 h-5" />
            </div>
            <p className="font-hand text-xl text-[#202020] font-bold flex items-center justify-center gap-1.5">
              <SketchPencilNib className="w-4 h-4" />
              <span>Blank frosted sheet</span>
            </p>
            <h3 className="font-display text-xl font-extrabold text-[#202020]">{emptyTitle}</h3>
            <p className="text-sm text-[#555555] leading-relaxed">{emptyDescription}</p>
            {onResetFilters && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-4 py-2 rounded-xl glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020] text-sm font-bold liquid-sheen"
                >
                  Reset all filters
                </button>
              </div>
            )}
          </div>
        </SketchBorderBox>
      </motion.div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
      {listings.map((listing, idx) => (
        <motion.div
          key={listing.id}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.04 }}
          transition={{
            duration: 0.48,
            delay: Math.min((idx % 6) * 0.05, 0.25),
            ease: CLASSIC_EASE,
          }}
          className="h-full"
        >
          <ProductCard
            listing={listing}
            index={idx}
            onToggleFavourite={onToggleFavourite}
            onQuickEdit={onQuickEdit && canEdit?.(listing) ? onQuickEdit : undefined}
          />
        </motion.div>
      ))}
    </div>
  );
}
