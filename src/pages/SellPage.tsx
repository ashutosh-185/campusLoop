import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Edit3, ImagePlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Listing } from '../types/index';
import { formatCurrency } from '../utils/marketplaceLogic';
import { ClassicTextReveal, RevealBlock } from '../components/MotionPrimitives';
import { SketchBorderBox, SketchHighlighter, SketchTapeStrip, SketchUnderline } from '../components/SketchPrimitives';
import { ListingForm } from '../components/ListingForm';
import { QuickEditListingModal } from '../components/QuickEditListingModal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';

export function SellPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showSuccess } = useToast();

  const [initialListing, setInitialListing] = useState<Listing | null>(null);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [quickEditTarget, setQuickEditTarget] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(Boolean(editId));
  const [error, setError] = useState('');

  const loadMyListings = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.getListings(
        user.role === 'admin' ? { status: 'all' } : { sellerId: user.id, status: 'all' },
      );
      setMyListings(res.listings);
    } catch {
      setMyListings([]);
    }
  }, [user]);

  useEffect(() => {
    if (!editId) {
      setInitialListing(null);
      setLoading(false);
      loadMyListings();
      return;
    }
    setLoading(true);
    api
      .getListingById(editId)
      .then((res) => setInitialListing(res.listing))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load listing for editing.'))
      .finally(() => setLoading(false));
  }, [editId, loadMyListings]);

  const handleSubmit = async (payload: Partial<Listing>) => {
    if (editId) {
      const res = await api.updateListing(editId, payload);
      showSuccess('Listing updated successfully.');
      navigate(`/marketplace/${res.listing.id}`);
    } else {
      const res = await api.createListing(payload);
      showSuccess('Your listing is now live in the campus marketplace!');
      navigate(`/marketplace/${res.listing.id}`);
    }
  };

  if (loading) return <LoadingSpinner label="Loading listing editor..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <p className="font-hand text-xl text-[#FF719C] font-bold">Listing Draft</p>
        <ClassicTextReveal>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
            <SketchHighlighter color="#78DCA0">
              <span className="relative inline-block">
                {editId ? 'Edit Your Product Listing' : 'Sell or Exchange an Item'}
                <SketchUnderline className="w-44 h-2 mt-0.5" color="#202020" delay={0.2} />
              </span>
            </SketchHighlighter>
          </h1>
        </ClassicTextReveal>
        <p className="text-sm text-[#555555] mt-1.5">
          {editId
            ? 'Update product pictures, selling price, or item details below.'
            : 'List college essentials to sell, rent, exchange, or donate—or quick-edit existing items below.'}
        </p>
      </div>

      <ErrorMessage message={error} />

      <RevealBlock className="relative">
        <SketchTapeStrip
          tint="#FFD83D"
          angle="-1.5deg"
          className="hidden sm:block absolute -top-2.5 left-8 z-20"
        />
        <SketchBorderBox variant={0} className="rounded-3xl" hoverAccent={false}>
          <div className="glass-panel liquid-iridescent-edge rounded-3xl p-6 sm:p-8">
            <ListingForm
              initialListing={initialListing}
              onSubmit={handleSubmit}
              submitLabel={editId ? 'Save Listing Changes' : 'Publish Listing'}
            />
          </div>
        </SketchBorderBox>
      </RevealBlock>

      {!editId && myListings.length > 0 && (
        <section className="space-y-4 pt-2">
          <div>
            <h2 className="font-display text-xl font-extrabold text-[#202020]">
              {user?.role === 'admin'
                ? 'All Listed Products — Quick Edit Photo & Price'
                : 'Your Listed Products — Quick Edit Photo & Price'}
            </h2>
            <p className="text-sm text-[#555555]">
              Need to adjust a price or swap product photos? Update any listed item directly here.
            </p>
          </div>

          <div className="space-y-3">
            {myListings.map((item, idx) => (
              <SketchBorderBox key={item.id} variant={idx} className="rounded-2xl" hoverAccent={false}>
                <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-14 rounded-xl bg-white/50 border border-white/85 overflow-hidden shrink-0">
                      {item.image_urls[0] && (
                        <img
                          src={item.image_urls[0]}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-[#555555]">
                        {item.listing_type} · {item.condition} · {item.status}
                      </p>
                      <Link
                        to={`/marketplace/${item.id}`}
                        className="font-display text-sm font-bold text-[#202020] hover:underline decoration-[#FF719C] truncate block transition-colors"
                      >
                        {item.title}
                      </Link>
                      <p className="font-mono text-sm font-bold text-[#202020] tabular-nums">
                        {formatCurrency(item.price, item.listing_type)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setQuickEditTarget(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl glass-button-ink text-xs font-bold hover:bg-[#FFD83D] hover:text-[#202020] whitespace-nowrap liquid-sheen"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Edit Photo &amp; Price</span>
                    </button>
                    <Link
                      to={`/sell?edit=${item.id}`}
                      className="inline-flex items-center gap-1 px-3 py-2 min-h-[38px] rounded-xl glass-button text-xs font-bold text-[#202020] hover:bg-[#76BFFF]/55 whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Full Edit</span>
                    </Link>
                  </div>
                </div>
              </SketchBorderBox>
            ))}
          </div>
        </section>
      )}

      {quickEditTarget && (
        <QuickEditListingModal
          listing={quickEditTarget}
          onClose={() => setQuickEditTarget(null)}
          onSaved={(updated) => {
            setMyListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
            showSuccess('Product picture and price updated.');
          }}
        />
      )}
    </div>
  );
}
