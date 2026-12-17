import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowUpRight, Heart, Package } from 'lucide-react';
import type { Listing } from '../types/index';
import { formatCurrency } from '../utils/marketplaceLogic';
import { CLASSIC_SPRING, SpotlightCard } from './MotionPrimitives';
import { SketchBorderBox, SketchTapeStrip } from './SketchPrimitives';

interface ProductCardProps {
  listing: Listing;
  index?: number;
  onToggleFavourite?: (listing: Listing) => void;
  onQuickEdit?: (listing: Listing) => void;
}

const TAPE_ANGLES = ['-2.2deg', '1.8deg', '-1.4deg', '2.5deg'] as const;
const TAPE_TINTS = ['#FFD83D', '#FF719C', '#76BFFF', '#78DCA0', '#A78BFA'] as const;

function typeTint(listingType: string): string {
  switch (listingType) {
    case 'Sell':
      return '#76BFFF';
    case 'Exchange':
      return '#A78BFA';
    case 'Rent':
      return '#FFD83D';
    case 'Donate':
      return '#78DCA0';
    default:
      return '#FF719C';
  }
}

export function ProductCard({
  listing,
  index = 0,
  onToggleFavourite,
  onQuickEdit,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);
  const [hoverImgError, setHoverImgError] = useState(false);
  const coverImage = listing.image_urls[0];
  const secondaryImage = listing.image_urls.length > 1 ? listing.image_urls[1] : undefined;
  const typeLabel = listing.listing_type === 'Donate' ? 'Free' : listing.listing_type;
  const tapeAngle = TAPE_ANGLES[index % TAPE_ANGLES.length];
  const tapeTint = TAPE_TINTS[index % TAPE_TINTS.length];
  const badgeColor = typeTint(listing.listing_type);

  return (
    <SpotlightCard className="rounded-2xl h-full" hoverLift={-5} maxTilt={2.6}>
      <SketchBorderBox variant={index} className="h-full rounded-2xl">
        <article className="group relative glass-card liquid-sheen rounded-2xl overflow-visible flex flex-col h-full">
          {/* Hand-torn translucent drafting tape strip */}
          <div className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 z-20">
            <SketchTapeStrip angle={tapeAngle} tint={tapeTint} />
          </div>

          <div className="relative aspect-4/3 bg-white/40 overflow-hidden border-b border-white/80 rounded-t-2xl paper-image-well">
            {coverImage && !imgError ? (
              <>
                <img
                  src={coverImage}
                  alt={listing.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05] group-hover:-translate-y-0.5"
                />
                {secondaryImage && !hoverImgError && (
                  <img
                    src={secondaryImage}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    onError={() => setHoverImgError(true)}
                    className="absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-hover:scale-[1.045]"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-[#202020]/10 opacity-80 group-hover:opacity-100 transition-opacity duration-300"
                />
              </>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-white/45 text-[#555555] px-4 text-center">
                <Package className="w-8 h-8 mb-2 text-[#555555]" />
                <span className="text-xs font-medium line-clamp-1">{listing.category}</span>
              </div>
            )}

            {onToggleFavourite && (
              <motion.button
                type="button"
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.86 }}
                transition={CLASSIC_SPRING}
                onClick={(e) => {
                  e.preventDefault();
                  onToggleFavourite(listing);
                }}
                aria-label={
                  listing.is_favourited
                    ? `Remove ${listing.title} from favourites`
                    : `Save ${listing.title} to favourites`
                }
                className={`absolute top-3 right-3 z-20 w-9 h-9 rounded-xl flex items-center justify-center transition-colors duration-150 ${
                  listing.is_favourited
                    ? 'glass-button-ink text-[#FF719C]'
                    : 'glass-button text-[#202020] hover:bg-[#FFD83D]/55'
                }`}
              >
                <motion.span
                  key={listing.is_favourited ? 'fav-on' : 'fav-off'}
                  initial={{ scale: listing.is_favourited ? 0.65 : 1 }}
                  animate={{ scale: listing.is_favourited ? [1, 1.32, 1] : 1 }}
                  transition={{ duration: 0.25 }}
                  className="flex items-center justify-center"
                >
                  <Heart className={`w-4 h-4 ${listing.is_favourited ? 'fill-current' : ''}`} />
                </motion.span>
              </motion.button>
            )}
          </div>

          <div className="p-5 flex-1 flex flex-col">
            <div className="flex items-center gap-2 text-xs font-medium text-[#555555] mb-2 truncate">
              <span
                className="px-2 py-0.5 rounded-lg border border-white/85 text-[#202020] text-[11px] font-bold uppercase shrink-0 shadow-xs backdrop-blur-sm"
                style={{ backgroundColor: `${badgeColor}99` }}
              >
                {typeLabel}
              </span>
              <span>{listing.condition}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{listing.category}</span>
              {listing.is_demo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-hand text-sm text-[#555555]">Demo</span>
                </>
              )}
            </div>

            <h3 className="font-display text-base font-extrabold text-[#202020] leading-snug line-clamp-2 mb-3">
              <Link to={`/marketplace/${listing.id}`} className="hover:underline decoration-[#FF719C] decoration-2 underline-offset-4 transition-colors duration-150">
                {listing.title}
              </Link>
            </h3>

            <div className="mt-auto pt-3 border-t border-[#202020]/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-mono text-base font-bold text-[#202020] tabular-nums">
                  {formatCurrency(listing.price, listing.listing_type)}
                </p>
                <p className="text-xs text-[#555555] truncate max-w-[140px]">
                  {listing.seller?.full_name || 'Campus Student'}
                </p>
              </div>

              <div className="relative z-20 flex items-center gap-1.5 shrink-0">
                {onQuickEdit && (
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => onQuickEdit(listing)}
                    aria-label={`Edit photo and price for ${listing.title}`}
                    className="px-2.5 py-2 rounded-xl text-xs font-bold glass-button text-[#202020] hover:bg-[#FFD83D]/55 whitespace-nowrap"
                  >
                    Edit
                  </motion.button>
                )}
                <motion.div whileTap={{ scale: 0.96 }}>
                  <Link
                    to={`/marketplace/${listing.id}`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020] whitespace-nowrap liquid-sheen"
                  >
                    <span>View details</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </motion.div>
              </div>
            </div>
          </div>
        </article>
      </SketchBorderBox>
    </SpotlightCard>
  );
}
