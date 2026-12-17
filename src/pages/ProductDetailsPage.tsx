import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  Box,
  Check,
  Flag,
  Heart,
  Image as ImageIcon,
  MapPin,
  MessageSquare,
  Repeat,
  Share2,
  ShoppingBag,
  UserCheck,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { BarterMatchResult, Listing, ListingRequest, RequestType } from '../types/index';
import {
  calculateFairPriceSuggestion,
  canAccessRequestChat,
  formatCurrency,
} from '../utils/marketplaceLogic';
import {
  CLASSIC_EASE,
  CLASSIC_SPRING,
  ClassicHairline,
  ClassicMagnetic,
  MOTION_VARIANTS,
  RevealBlock,
  SpotlightCard,
} from '../components/MotionPrimitives';
import {
  SketchBorderBox,
  SketchPencilNib,
  SketchTapeStrip,
  SketchUnderline,
} from '../components/SketchPrimitives';
import { ProductImageGallery } from '../components/ProductImageGallery';
import { Hero3DShowcase } from '../components/Hero3DShowcase';
import { mapCategoryTo3DItem } from '../three/campusModels';
import { QuickEditListingModal } from '../components/QuickEditListingModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';

const REPORT_REASONS = [
  'Inappropriate content',
  'Misleading price or condition',
  'Prohibited campus item',
  'Spam or duplicate',
  'Suspected scam',
];

export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [listing, setListing] = useState<Listing | null>(null);
  const [barterMatches, setBarterMatches] = useState<BarterMatchResult[]>([]);
  const [myActiveListings, setMyActiveListings] = useState<Listing[]>([]);
  const [existingRequest, setExistingRequest] = useState<ListingRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [viewMode, setViewMode] = useState<'photos' | '3d'>('photos');

  const [activeRequestModal, setActiveRequestModal] = useState<RequestType | null>(null);
  const [offeredListingId, setOfferedListingId] = useState('');
  const [requestMessage, setRequestMessage] = useState('');
  const [submittingRequest, setSubmittingRequest] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [quickEditOpen, setQuickEditOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDescription, setReportDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError('');
    setViewMode('photos');
    api
      .getListingById(id)
      .then((res) => {
        setListing(res.listing);
        setBarterMatches(res.barterMatches || []);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to load listing.');
      })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!activeRequestModal && !reportOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!submittingRequest) setActiveRequestModal(null);
        if (!submittingReport) setReportOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeRequestModal, reportOpen, submittingRequest, submittingReport]);

  useEffect(() => {
    if (user && id) {
      api
        .getListings({ sellerId: user.id, status: 'active' })
        .then((res) => {
          setMyActiveListings(res.listings);
          if (res.listings[0]) {
            setOfferedListingId(res.listings[0].id);
          }
        })
        .catch(() => {});

      api
        .getRequests()
        .then((res) => {
          const match =
            res.requests.find(
              (r) => r.listing_id === id && canAccessRequestChat(r.status),
            ) ||
            res.requests.find((r) => r.listing_id === id && r.status === 'pending') ||
            null;
          setExistingRequest(match);
        })
        .catch(() => {});
    } else {
      setExistingRequest(null);
    }
  }, [user, id]);

  const handleShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      showSuccess('Listing link copied to clipboard!');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      showError('Unable to copy link in this browser.');
    }
  };

  const handleToggleFavourite = async () => {
    if (!listing) return;
    if (!user) {
      navigate('/auth', { state: { from: `/marketplace/${listing.id}` } });
      return;
    }
    try {
      if (listing.is_favourited) {
        await api.removeFavourite(listing.id);
        setListing({ ...listing, is_favourited: false });
        showSuccess('Removed from favourites.');
      } else {
        await api.addFavourite(listing.id);
        setListing({ ...listing, is_favourited: true });
        showSuccess('Added to favourites.');
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update favourites.');
    }
  };

  const openRequestModal = (type: RequestType) => {
    if (!user) {
      navigate('/auth', { state: { from: `/marketplace/${id}` } });
      return;
    }
    setActiveRequestModal(type);
  };

  const handleRequestSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!listing || !activeRequestModal) return;

    if (activeRequestModal === 'exchange' && !offeredListingId) {
      showError('Please select one of your active listings to offer in exchange.');
      return;
    }

    setSubmittingRequest(true);
    try {
      const created = await api.createRequest({
        listing_id: listing.id,
        request_type: activeRequestModal,
        offered_listing_id: activeRequestModal === 'exchange' ? offeredListingId : null,
        message: requestMessage.trim(),
      });
      setExistingRequest(created.request);
      showSuccess(
        activeRequestModal === 'exchange'
          ? 'Exchange request sent! Chat unlocks once the seller accepts.'
          : `${activeRequestModal === 'rental' ? 'Rental' : 'Purchase'} request sent! Chat unlocks once accepted.`,
      );
      setActiveRequestModal(null);
      setRequestMessage('');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!listing) return;
    setSubmittingReport(true);
    try {
      await api.createReport({
        listing_id: listing.id,
        reason: reportReason,
        description: reportDescription.trim(),
      });
      showSuccess('Report submitted for admin moderation review.');
      setReportOpen(false);
      setReportDescription('');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) return <LoadingSpinner label="Opening product sketchbook sheet..." />;

  if (error || !listing) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 space-y-4">
        <ErrorMessage message={error || 'Listing not found.'} />
        <Link to="/marketplace" className="inline-flex items-center gap-2 text-sm font-bold text-[#202020] underline decoration-[#FF719C] decoration-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </Link>
      </div>
    );
  }

  const isOwner = user?.id === listing.seller_id;
  const fairPrice =
    listing.original_price && listing.original_price > 0
      ? calculateFairPriceSuggestion({
          originalPrice: listing.original_price,
          category: listing.category,
          condition: listing.condition,
        })
      : null;

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#555555] hover:text-[#202020] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Marketplace</span>
        </Link>

        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleShareLink}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl glass-button text-xs font-bold text-[#202020] hover:bg-[#FFD83D]/55"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? 'Link Copied' : 'Share Listing'}</span>
        </motion.button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Sticky Product Photo Gallery OR Interactive 3D Model View */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl glass-panel">
              <button
                type="button"
                onClick={() => setViewMode('photos')}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  viewMode === 'photos'
                    ? 'text-[#F8F5ED]'
                    : 'text-[#555555] hover:text-[#202020]'
                }`}
              >
                {viewMode === 'photos' && (
                  <motion.span
                    layoutId="pdp-view-mode-pill"
                    transition={CLASSIC_SPRING}
                    className="absolute inset-0 rounded-xl glass-button-ink"
                  />
                )}
                <ImageIcon className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Photo Sheet</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  viewMode === '3d'
                    ? 'text-[#202020]'
                    : 'text-[#555555] hover:text-[#202020]'
                }`}
              >
                {viewMode === '3d' && (
                  <motion.span
                    layoutId="pdp-view-mode-pill"
                    transition={CLASSIC_SPRING}
                    className="absolute inset-0 rounded-xl glass-button glass-tint-yellow"
                  />
                )}
                <Box className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Inspect 3D Gear</span>
              </button>
            </div>
            <span className="font-hand text-base text-[#555555] hidden sm:inline">
              {viewMode === 'photos' ? 'Click image to zoom' : 'Drag 3D studio object to rotate'}
            </span>
          </div>

          <AnimatePresence mode="wait">
            {viewMode === 'photos' ? (
              <motion.div
                key="pdp-mode-photos"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: CLASSIC_EASE }}
              >
                <ProductImageGallery images={listing.image_urls} title={listing.title} />
              </motion.div>
            ) : (
              <motion.div
                key="pdp-mode-3d"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: CLASSIC_EASE }}
              >
                <Hero3DShowcase
                  initialItem={mapCategoryTo3DItem(listing.category)}
                  heightClass="h-[380px] sm:h-[450px]"
                  labelBadge={`3D Category Reference · ${listing.category}`}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right: Contiguous Purchase & Specification Glass Folio */}
        <RevealBlock yOffset={14} className="lg:col-span-5 relative">
          <SketchTapeStrip
            tint="#FF719C"
            angle="1.8deg"
            className="hidden sm:block absolute -top-2.5 right-8 z-20"
          />
          <SketchBorderBox variant={2} className="rounded-3xl" hoverAccent={false}>
            <div className="glass-panel liquid-iridescent-edge rounded-3xl p-6 space-y-6">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#202020]/10">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#555555]">
                    FOLIO SPEC
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg glass-tint-yellow border border-white/85 font-hand text-sm font-bold text-[#202020] capitalize">
                    {listing.status} sheet
                  </span>
                </div>

                <div className="flex items-center flex-wrap gap-2 text-xs font-medium text-[#555555] pt-1">
                  <span className="px-2.5 py-0.5 rounded-lg glass-tint-blue border border-white/85 font-bold text-[#202020]">
                    {listing.listing_type === 'Donate' ? 'Free Donation' : listing.listing_type}
                  </span>
                  <span>{listing.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{listing.condition}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#202020] leading-snug">
                  <span className="relative inline-block">
                    {listing.title}
                    <SketchUnderline className="w-40 h-2 mt-0.5" color="#FF719C" delay={0.2} />
                  </span>
                </h1>

                <div className="flex items-baseline gap-3 pt-1">
                  <p className="font-mono text-2xl font-extrabold text-[#202020] tabular-nums">
                    {formatCurrency(listing.price, listing.listing_type)}
                  </p>
                  {listing.original_price && listing.original_price > 0 && (
                    <p className="text-xs text-[#555555] line-through font-mono tabular-nums">
                      Retail ₹{listing.original_price}
                    </p>
                  )}
                </div>

                {fairPrice && listing.listing_type !== 'Donate' && (
                  <p className="font-hand text-lg text-[#202020] flex items-center gap-1.5 pt-0.5">
                    <SketchPencilNib className="w-4 h-4 shrink-0 text-[#FF719C]" />
                    <span>
                      Fair range: ₹{fairPrice.minPrice}–₹{fairPrice.maxPrice} ({fairPrice.savingsPercent}% student savings)
                    </span>
                  </p>
                )}
              </div>

              <p className="text-sm text-[#202020] leading-relaxed whitespace-pre-line border-t border-[#202020]/10 pt-4">
                {listing.description}
              </p>

              {listing.exchange_preferences && (
                <div className="rounded-xl glass-card p-3.5 text-xs space-y-1">
                  <span className="font-bold text-[#202020] block">
                    Exchange &amp; Pickup Notes
                  </span>
                  <span className="text-[#555555]">{listing.exchange_preferences}</span>
                </div>
              )}

              {/* Public Seller Info */}
              <div className="border-t border-[#202020]/10 pt-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[#202020]">
                  <UserCheck className="w-4 h-4 text-[#A78BFA] shrink-0 mr-0.5 stroke-[2.4]" />
                  <span className="font-bold">{listing.seller?.full_name}</span>
                  <span className="text-[#555555]">
                    · {listing.seller?.department} ({listing.seller?.study_year})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[#555555]">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{listing.seller?.college_name}</span>
                </div>
              </div>

              {/* Primary Actions */}
              <div className="border-t border-[#202020]/10 pt-5 space-y-3">
                {isOwner || user?.role === 'admin' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setQuickEditOpen(true)}
                      className="w-full py-3 px-4 min-h-[44px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] whitespace-nowrap liquid-sheen"
                    >
                      Edit Photo &amp; Price
                    </button>
                    <Link
                      to={`/sell?edit=${listing.id}`}
                      className="block w-full text-center py-3 px-4 min-h-[44px] rounded-xl glass-button text-[#202020] text-sm font-bold hover:bg-[#76BFFF]/55 whitespace-nowrap"
                    >
                      Edit Full Listing
                    </Link>
                  </div>
                ) : listing.status !== 'active' ? (
                  <div className="rounded-xl glass-card text-center py-3 text-sm font-bold text-[#555555]">
                    This item is marked as {listing.status}.
                  </div>
                ) : (
                  <>
                    {existingRequest && canAccessRequestChat(existingRequest.status) && (
                      <Link
                        to={`/dashboard?tab=chats&chat=${existingRequest.id}`}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 min-h-[44px] rounded-xl glass-button glass-tint-green text-[#202020] text-sm font-bold hover:bg-[#FFD83D]/60 whitespace-nowrap"
                      >
                        <MessageSquare className="w-4 h-4 shrink-0" />
                        <span>Open Buyer–Seller Chat</span>
                      </Link>
                    )}

                    {existingRequest && existingRequest.status === 'pending' && (
                      <div className="rounded-xl glass-tint-yellow border border-white/85 px-3.5 py-2.5 text-xs font-medium text-[#202020]">
                        Request sent — direct chat with the seller unlocks once accepted.
                      </div>
                    )}

                    <ClassicMagnetic strength={3} className="w-full">
                      <button
                        type="button"
                        onClick={() => openRequestModal('purchase')}
                        className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 min-h-[44px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FF719C] hover:text-[#202020] whitespace-nowrap liquid-sheen"
                      >
                        <ShoppingBag className="w-4 h-4 shrink-0" />
                        <span>
                          {listing.listing_type === 'Donate'
                            ? 'Request Free Item'
                            : 'Send Purchase Request'}
                        </span>
                      </button>
                    </ClassicMagnetic>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => openRequestModal('exchange')}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[42px] rounded-xl glass-button text-[#202020] text-xs font-bold hover:bg-[#A78BFA]/45 whitespace-nowrap"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                        <span>Request Exchange</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openRequestModal('rental')}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[42px] rounded-xl glass-button text-xs font-bold text-[#202020] hover:bg-[#76BFFF]/45 whitespace-nowrap"
                      >
                        <Repeat className="w-3.5 h-3.5 shrink-0" />
                        <span>Request Rental</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={handleToggleFavourite}
                        className={`inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[42px] rounded-xl text-xs font-bold transition-colors whitespace-nowrap ${
                          listing.is_favourited
                            ? 'glass-button glass-tint-pink text-[#202020]'
                            : 'glass-button text-[#202020] hover:bg-[#FFD83D]/55'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 shrink-0 ${listing.is_favourited ? 'fill-current' : ''}`} />
                        <span>{listing.is_favourited ? 'Saved' : 'Add to Favourites'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!user) {
                            navigate('/auth', { state: { from: `/marketplace/${listing.id}` } });
                            return;
                          }
                          setReportOpen(true);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 min-h-[42px] rounded-xl glass-button text-xs font-bold text-[#555555] hover:text-[#202020] hover:bg-[#FF719C]/35 whitespace-nowrap"
                      >
                        <Flag className="w-3.5 h-3.5 shrink-0" />
                        <span>Report Listing</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </SketchBorderBox>
        </RevealBlock>
      </div>

      {/* Related Products / Smart Barter Matching */}
      {barterMatches.length > 0 && (
        <section className="space-y-4 pt-4">
          <ClassicHairline className="mb-4" />
          <div>
            <p className="font-hand text-xl text-[#A78BFA] font-bold">Related Frosted Gear</p>
            <h2 className="font-display text-2xl font-extrabold text-[#202020]">
              Smart Barter Matches
            </h2>
            <p className="text-sm text-[#555555]">
              Suggested campus items with complementary categories or exchange preferences.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {barterMatches.map((match, idx) => (
              <SpotlightCard key={match.listing.id} className="rounded-2xl" hoverLift={-3}>
                <SketchBorderBox variant={idx + 1} className="rounded-2xl h-full">
                  <Link
                    to={`/marketplace/${match.listing.id}`}
                    className="glass-card liquid-sheen rounded-2xl p-4 flex items-center gap-4 h-full"
                  >
                    <div className="w-16 h-16 rounded-xl bg-white/50 border border-white/85 overflow-hidden shrink-0 paper-image-well">
                      {match.listing.image_urls[0] && (
                        <img
                          src={match.listing.image_urls[0]}
                          alt={match.listing.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-mono font-bold text-[#202020] glass-tint-green px-2 py-0.5 rounded-lg inline-block tabular-nums border border-white/85">
                        {match.matchScore}% match · {match.matchReason}
                      </p>
                      <h3 className="text-sm font-bold text-[#202020] truncate">
                        {match.listing.title}
                      </h3>
                      <p className="text-xs text-[#555555] font-mono tabular-nums">
                        {formatCurrency(match.listing.price, match.listing.listing_type)}
                      </p>
                    </div>
                  </Link>
                </SketchBorderBox>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Frosted Liquid Glass Request Modal */}
      <AnimatePresence>
        {activeRequestModal && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-modal-title"
            {...MOTION_VARIANTS.modalOverlay}
            onClick={() => {
              if (!submittingRequest) setActiveRequestModal(null);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#202020]/45 backdrop-blur-sm p-4"
          >
            <motion.form
              onSubmit={handleRequestSubmit}
              onClick={(e) => e.stopPropagation()}
              {...MOTION_VARIANTS.modalPanel}
              className="relative w-full max-w-lg glass-modal liquid-iridescent-edge rounded-3xl p-6 space-y-4"
            >
              <SketchTapeStrip
                tint="#FFD83D"
                angle="-2deg"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
              />
              <h3 id="request-modal-title" className="font-display text-lg font-extrabold text-[#202020] capitalize">
                Send {activeRequestModal} Request
              </h3>
              <p className="text-sm text-[#555555]">
                For <span className="font-bold text-[#202020]">{listing.title}</span>
              </p>

              {activeRequestModal === 'exchange' && (
                <div>
                  <label htmlFor="offered-listing-select" className="block text-sm font-bold text-[#202020] mb-1.5">
                    Select Your Item to Offer *
                  </label>
                  {myActiveListings.length === 0 ? (
                    <div className="rounded-xl glass-card p-3 text-xs text-[#202020] space-y-2">
                      <p>You need at least one active listing of your own to propose an exchange.</p>
                      <Link
                        to="/sell"
                        className="inline-block font-bold text-[#202020] underline decoration-[#FF719C] decoration-2"
                      >
                        Post an item first
                      </Link>
                    </div>
                  ) : (
                    <select
                      id="offered-listing-select"
                      value={offeredListingId}
                      onChange={(e) => setOfferedListingId(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl glass-input text-sm text-[#202020] focus:outline-none"
                    >
                      {myActiveListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({formatCurrency(item.price, item.listing_type)})
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label htmlFor="request-message" className="block text-sm font-bold text-[#202020] mb-1.5">
                  Message to Seller (Optional)
                </label>
                <textarea
                  id="request-message"
                  rows={3}
                  value={requestMessage}
                  onChange={(e) => setRequestMessage(e.target.value)}
                  placeholder="Suggest a campus meetup spot (e.g., Library Gate at 4 PM) or ask a quick question..."
                  className="w-full p-3 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveRequestModal(null)}
                  className="px-4 py-2 min-h-[40px] rounded-xl glass-button text-sm font-bold text-[#202020]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    submittingRequest ||
                    (activeRequestModal === 'exchange' && myActiveListings.length === 0)
                  }
                  className="px-5 py-2 min-h-[40px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] disabled:opacity-60 liquid-sheen"
                >
                  {submittingRequest ? 'Sending...' : 'Send Request'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Listing Modal */}
      <AnimatePresence>
        {reportOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-modal-title"
            {...MOTION_VARIANTS.modalOverlay}
            onClick={() => {
              if (!submittingReport) setReportOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#202020]/45 backdrop-blur-sm p-4"
          >
            <motion.form
              onSubmit={handleReportSubmit}
              onClick={(e) => e.stopPropagation()}
              {...MOTION_VARIANTS.modalPanel}
              className="relative w-full max-w-md glass-modal liquid-iridescent-edge rounded-3xl p-6 space-y-4"
            >
              <SketchTapeStrip
                tint="#FF719C"
                angle="1.5deg"
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
              />
              <h3 id="report-modal-title" className="font-display text-lg font-extrabold text-[#202020]">
                Report Listing
              </h3>
              <div>
                <label htmlFor="report-reason" className="block text-sm font-bold text-[#202020] mb-1.5">
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl glass-input text-sm text-[#202020]"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="report-desc" className="block text-sm font-bold text-[#202020] mb-1.5">
                  Details for Admin Review
                </label>
                <textarea
                  id="report-desc"
                  rows={3}
                  value={reportDescription}
                  onChange={(e) => setReportDescription(e.target.value)}
                  placeholder="Explain why this listing violates campus marketplace guidelines..."
                  className="w-full p-3 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="px-4 py-2 min-h-[40px] rounded-xl glass-button text-sm font-bold text-[#202020]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="px-5 py-2 min-h-[40px] rounded-xl glass-button glass-tint-pink text-[#202020] text-sm font-bold hover:bg-[#FFD83D]/60 disabled:opacity-60"
                >
                  {submittingReport ? 'Submitting...' : 'Submit Report'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {quickEditOpen && (
        <QuickEditListingModal
          listing={listing}
          onClose={() => setQuickEditOpen(false)}
          onSaved={(updated) => {
            setListing(updated);
            showSuccess('Product picture and price updated.');
          }}
        />
      )}
    </div>
  );
}
