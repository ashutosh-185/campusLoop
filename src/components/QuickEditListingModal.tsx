import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ImagePlus, RefreshCw, Star, Trash2, X } from 'lucide-react';
import type { Listing, ListingType } from '../types/index';
import { api } from '../services/api';
import { calculateFairPriceSuggestion, LISTING_TYPES } from '../utils/marketplaceLogic';
import { MOTION_VARIANTS } from './MotionPrimitives';
import { ErrorMessage } from './ErrorMessage';

interface QuickEditListingModalProps {
  listing: Listing | null;
  onClose: () => void;
  onSaved: (updated: Listing) => void;
}

export function QuickEditListingModal({
  listing,
  onClose,
  onSaved,
}: QuickEditListingModalProps) {
  const [price, setPrice] = useState(listing ? String(listing.price) : '');
  const [listingType, setListingType] = useState<ListingType>(
    listing?.listing_type || 'Sell',
  );
  const [imageUrls, setImageUrls] = useState<string[]>(listing?.image_urls || []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!listing || saving) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, saving, onClose]);

  if (!listing) return null;

  const fairPrice =
    listing.original_price && listing.original_price > 0
      ? calculateFairPriceSuggestion({
          originalPrice: listing.original_price,
          category: listing.category,
          condition: listing.condition,
        })
      : null;

  const handleAddPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (imageUrls.length + files.length > 5) {
      setError('You can attach up to 5 photos per listing.');
      return;
    }

    setError('');
    setUploading(true);
    try {
      const res = await api.uploadImages(files);
      const uploadedUrls = Array.isArray(res?.urls)
        ? res.urls.filter((u): u is string => typeof u === 'string' && u.length > 0)
        : [];
      if (uploadedUrls.length === 0) {
        setError('Image upload did not return any photo URLs. Please try again.');
        return;
      }
      setImageUrls((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleReplacePhoto = async (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);
    try {
      const res = await api.uploadImages([file]);
      const nextUrl = Array.isArray(res?.urls) ? res.urls[0] : undefined;
      if (!nextUrl) {
        setError('Photo replacement did not return a valid URL. Please try again.');
        return;
      }
      setImageUrls((prev) => prev.map((u, i) => (i === index ? nextUrl : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to replace photo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setAsCover = (index: number) => {
    if (index === 0) return;
    setImageUrls((prev) => {
      const chosen = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      return [chosen, ...rest];
    });
  };

  const removeImage = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const numericPrice = listingType === 'Donate' ? 0 : Number(price);
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Please enter a valid non-negative price.');
      return;
    }
    if ((listingType === 'Sell' || listingType === 'Rent') && numericPrice <= 0) {
      setError('Selling and rental prices must be greater than 0.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.updateListing(listing.id, {
        title: listing.title,
        description: listing.description,
        category: listing.category,
        condition: listing.condition,
        listing_type: listingType,
        price: numericPrice,
        original_price: listing.original_price,
        exchange_preferences: listing.exchange_preferences,
        image_urls: imageUrls,
        status: listing.status,
      });
      onSaved(res.listing);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save changes.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-edit-title"
      {...MOTION_VARIANTS.modalOverlay}
      onClick={() => {
        if (!saving) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202020]/45 backdrop-blur-sm p-4"
    >
      <motion.form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        {...MOTION_VARIANTS.modalPanel}
        className="w-full max-w-xl glass-modal liquid-iridescent-edge rounded-3xl p-6 space-y-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="quick-edit-title" className="font-display text-lg font-extrabold text-[#202020]">
              Edit Picture &amp; Price
            </h2>
            <p className="text-xs text-[#555555] mt-0.5 line-clamp-1">{listing.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick edit dialog"
            className="p-2 rounded-xl text-[#555555] hover:text-[#202020] hover:bg-[#FFD83D]/45 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <ErrorMessage message={error} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="quick-edit-type" className="block text-sm font-bold text-[#202020] mb-1.5">
              Listing Type
            </label>
            <select
              id="quick-edit-type"
              value={listingType}
              onChange={(e) => setListingType(e.target.value as ListingType)}
              className="w-full h-11 px-3 rounded-xl glass-input text-sm text-[#202020] focus:outline-none"
            >
              {LISTING_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="quick-edit-price" className="block text-sm font-bold text-[#202020] mb-1.5">
              {listingType === 'Rent'
                ? 'Monthly Rental Price (₹)'
                : listingType === 'Donate'
                  ? 'Price (Free)'
                  : 'Selling Price (₹)'}
            </label>
            <input
              id="quick-edit-price"
              type="number"
              min="0"
              disabled={listingType === 'Donate'}
              required={listingType === 'Sell' || listingType === 'Rent'}
              value={listingType === 'Donate' ? '0' : price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl glass-input font-mono text-sm tabular-nums text-[#202020] disabled:opacity-50 focus:outline-none"
            />
          </div>
        </div>

        {fairPrice && listingType !== 'Donate' && (
          <div className="rounded-xl glass-tint-yellow border border-white/85 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
            <span className="text-[#202020] font-medium">
              Fair price range: ₹{fairPrice.minPrice}–₹{fairPrice.maxPrice}
            </span>
            <button
              type="button"
              onClick={() => setPrice(String(fairPrice.recommendedPrice))}
              className="px-2.5 py-1 rounded-lg glass-button-ink font-bold hover:bg-[#78DCA0] hover:text-[#202020]"
            >
              Use ₹{fairPrice.recommendedPrice}
            </button>
          </div>
        )}

        <div className="space-y-3">
          <label className="block text-sm font-bold text-[#202020]">
            Product Pictures ({imageUrls.length}/5)
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {imageUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="rounded-xl glass-card overflow-hidden flex flex-col"
              >
                <div className="relative aspect-4/3 bg-white/40">
                  <img
                    src={url}
                    alt={`Product photo ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg glass-tint-yellow border border-white/85 text-[#202020] text-[10px] font-bold">
                      Cover
                    </span>
                  )}
                </div>

                <div className="p-1.5 flex items-center justify-between gap-1 bg-white/60 border-t border-white/80">
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-[#202020] hover:bg-[#76BFFF]/35 cursor-pointer">
                    <RefreshCw className="w-3 h-3" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(e) => handleReplacePhoto(idx, e)}
                      className="sr-only"
                    />
                  </label>

                  <div className="flex items-center gap-0.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        title="Set as cover photo"
                        aria-label={`Set photo ${idx + 1} as cover`}
                        className="p-1 rounded-lg text-[#555555] hover:text-[#202020] hover:bg-[#FFD83D]/50"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="p-1 rounded-lg text-rose-700 hover:bg-[#FF719C]/35"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {imageUrls.length < 5 && (
              <label className="aspect-4/3 rounded-xl border border-dashed border-[#202020]/25 glass-card hover:bg-[#FFD83D]/25 transition-colors flex flex-col items-center justify-center gap-1 cursor-pointer text-xs font-bold text-[#202020]">
                <ImagePlus className="w-5 h-5" />
                <span>{uploading ? 'Uploading...' : 'Add Photo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={handleAddPhotos}
                  className="sr-only"
                />
              </label>
            )}
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-[#202020]/10">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-xl glass-button text-sm font-bold text-[#202020]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-5 py-2 min-h-[40px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] disabled:opacity-60 liquid-sheen"
          >
            {saving ? 'Saving...' : 'Save Photo & Price'}
          </button>
        </div>
      </motion.form>
    </motion.div>
  );
}
