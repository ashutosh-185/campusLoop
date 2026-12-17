import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, RefreshCw, Star, Trash2 } from 'lucide-react';
import type {
  Listing,
  ListingCategory,
  ListingCondition,
  ListingType,
} from '../types/index';
import {
  calculateFairPriceSuggestion,
  LISTING_CATEGORIES,
  LISTING_CONDITIONS,
  LISTING_TYPES,
  validateListingInput,
} from '../utils/marketplaceLogic';
import { api } from '../services/api';
import { SketchPencilNib } from './SketchPrimitives';
import { ErrorMessage } from './ErrorMessage';

interface ListingFormProps {
  initialListing?: Listing | null;
  onSubmit: (payload: Partial<Listing>) => Promise<void>;
  submitLabel?: string;
}

export function ListingForm({
  initialListing,
  onSubmit,
  submitLabel = 'Publish Listing',
}: ListingFormProps) {
  const [title, setTitle] = useState(initialListing?.title || '');
  const [description, setDescription] = useState(initialListing?.description || '');
  const [category, setCategory] = useState<ListingCategory>(
    initialListing?.category || 'Textbooks & Notes',
  );
  const [condition, setCondition] = useState<ListingCondition>(
    initialListing?.condition || 'Like New',
  );
  const [listingType, setListingType] = useState<ListingType>(
    initialListing?.listing_type || 'Sell',
  );
  const [price, setPrice] = useState<string>(
    initialListing ? String(initialListing.price) : '',
  );
  const [originalPrice, setOriginalPrice] = useState<string>(
    initialListing?.original_price ? String(initialListing.original_price) : '',
  );
  const [exchangePreferences, setExchangePreferences] = useState(
    initialListing?.exchange_preferences || '',
  );
  const [imageUrls, setImageUrls] = useState<string[]>(initialListing?.image_urls || []);
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initialListing) return;
    setTitle(initialListing.title);
    setDescription(initialListing.description);
    setCategory(initialListing.category);
    setCondition(initialListing.condition);
    setListingType(initialListing.listing_type);
    setPrice(String(initialListing.price));
    setOriginalPrice(initialListing.original_price ? String(initialListing.original_price) : '');
    setExchangePreferences(initialListing.exchange_preferences || '');
    setImageUrls(initialListing.image_urls || []);
  }, [initialListing]);

  const fairPriceEstimate = useMemo(() => {
    const orig = Number(originalPrice);
    if (!orig || orig <= 0) return null;
    return calculateFairPriceSuggestion({
      originalPrice: orig,
      category,
      condition,
    });
  }, [originalPrice, category, condition]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (imageUrls.length + files.length > 5) {
      setError('You can attach up to 5 images per listing.');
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

  const handleReplaceImage = async (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);
    try {
      const res = await api.uploadImages([file]);
      const nextUrl = Array.isArray(res?.urls) ? res.urls[0] : undefined;
      if (!nextUrl) {
        setError('Image replacement did not return a valid URL. Please try again.');
        return;
      }
      setImageUrls((prev) => prev.map((u, i) => (i === index ? nextUrl : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to replace image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const setAsCover = (index: number) => {
    if (index === 0) return;
    setImageUrls((prev) => {
      const target = prev[index];
      return [target, ...prev.filter((_, i) => i !== index)];
    });
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlDraft.trim();
    if (!trimmed) return;
    if (imageUrls.length >= 5) {
      setError('You can attach up to 5 images per listing.');
      return;
    }
    setImageUrls((prev) => [...prev, trimmed]);
    setImageUrlDraft('');
    setError('');
  };

  const removeImage = (index: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const numericPrice = listingType === 'Donate' ? 0 : Number(price || 0);
    const check = validateListingInput({
      title,
      description,
      category,
      price: numericPrice,
      condition,
      listing_type: listingType,
    });

    if (!check.valid) {
      setError(Object.values(check.errors)[0]);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        listing_type: listingType,
        price: numericPrice,
        original_price: originalPrice ? Number(originalPrice) : null,
        exchange_preferences: exchangePreferences.trim(),
        image_urls: imageUrls,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <ErrorMessage message={error} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label htmlFor="listing-title" className="block text-sm font-bold text-[#202020] mb-1.5">
            Product Title *
          </label>
          <input
            id="listing-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Casio FX-991EX Scientific Calculator"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="listing-type" className="block text-sm font-bold text-[#202020] mb-1.5">
            Listing Type *
          </label>
          <select
            id="listing-type"
            value={listingType}
            onChange={(e) => setListingType(e.target.value as ListingType)}
            className={inputClass}
          >
            {LISTING_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="listing-category" className="block text-sm font-bold text-[#202020] mb-1.5">
            Category *
          </label>
          <select
            id="listing-category"
            value={category}
            onChange={(e) => setCategory(e.target.value as ListingCategory)}
            className={inputClass}
          >
            {LISTING_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="listing-condition" className="block text-sm font-bold text-[#202020] mb-1.5">
            Product Condition *
          </label>
          <select
            id="listing-condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value as ListingCondition)}
            className={inputClass}
          >
            {LISTING_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="listing-original-price" className="block text-sm font-bold text-[#202020] mb-1.5">
            Original Retail Price (₹, optional)
          </label>
          <input
            id="listing-original-price"
            type="number"
            min="0"
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            placeholder="e.g., 1450"
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="listing-price" className="block text-sm font-bold text-[#202020] mb-1.5">
            {listingType === 'Rent'
              ? 'Monthly Rental Price (₹) *'
              : listingType === 'Donate'
                ? 'Price (Free Donation)'
                : listingType === 'Exchange'
                  ? 'Estimated Item Value (₹, optional)'
                  : 'Selling Price (₹) *'}
          </label>
          <input
            id="listing-price"
            type="number"
            min="0"
            disabled={listingType === 'Donate'}
            required={listingType === 'Sell' || listingType === 'Rent'}
            value={listingType === 'Donate' ? '0' : price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder={listingType === 'Donate' ? '0 (Free)' : 'e.g., 850'}
            className={`${inputClass} font-mono tabular-nums disabled:opacity-50`}
          />

          {fairPriceEstimate && listingType !== 'Donate' && (
            <div className="mt-2.5 rounded-xl glass-tint-yellow border border-white/85 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-bold text-[#202020] flex items-center gap-1.5">
                  <SketchPencilNib className="w-3.5 h-3.5 text-[#202020]" />
                  <span>
                    Fair Price Suggestion: ₹{fairPriceEstimate.minPrice} – ₹{fairPriceEstimate.maxPrice} (Recommended ₹{fairPriceEstimate.recommendedPrice})
                  </span>
                </p>
                <p className="text-xs text-[#555555]">{fairPriceEstimate.rationale}</p>
              </div>
              <button
                type="button"
                onClick={() => setPrice(String(fairPriceEstimate.recommendedPrice))}
                className="px-3 py-1.5 rounded-xl glass-button-ink text-xs font-bold hover:bg-[#78DCA0] hover:text-[#202020] shrink-0"
              >
                Use ₹{fairPriceEstimate.recommendedPrice}
              </button>
            </div>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="listing-description" className="block text-sm font-bold text-[#202020] mb-1.5">
            Description *
          </label>
          <textarea
            id="listing-description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe condition, semester usage, included accessories, and preferred campus pickup spot..."
            className="w-full p-3.5 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label htmlFor="listing-exchange-prefs" className="block text-sm font-bold text-[#202020] mb-1.5">
            Exchange / Pickup Preferences (Optional)
          </label>
          <input
            id="listing-exchange-prefs"
            type="text"
            value={exchangePreferences}
            onChange={(e) => setExchangePreferences(e.target.value)}
            placeholder="e.g., Open to trading for engineering drawing kit or 2nd-year textbooks"
            className={inputClass}
          />
        </div>

        <div className="md:col-span-2 space-y-3">
          <label className="block text-sm font-bold text-[#202020]">
            Product Pictures (Up to 5 photos — upload, replace, or reorder cover)
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {imageUrls.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="rounded-xl overflow-hidden glass-card flex flex-col"
              >
                <div className="relative aspect-4/3 bg-white/40">
                  <img
                    src={url}
                    alt={`Listing upload ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-lg glass-tint-yellow border border-white/85 text-[#202020] text-[10px] font-bold">
                      Cover
                    </span>
                  )}
                </div>

                <div className="p-1.5 bg-white/60 border-t border-white/80 flex items-center justify-between gap-1">
                  <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-[#202020] hover:bg-[#76BFFF]/35 cursor-pointer">
                    <RefreshCw className="w-3 h-3" />
                    <span>Replace</span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      onChange={(e) => handleReplaceImage(idx, e)}
                      className="sr-only"
                    />
                  </label>

                  <div className="flex items-center gap-0.5">
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => setAsCover(idx)}
                        title="Set as cover photo"
                        aria-label={`Set image ${idx + 1} as cover`}
                        className="p-1 rounded-lg text-[#555555] hover:text-[#202020] hover:bg-[#FFD83D]/50"
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      aria-label={`Remove image ${idx + 1}`}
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
                <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={handleImageUpload}
                  className="sr-only"
                />
              </label>
            )}
          </div>

          {imageUrls.length < 5 && (
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <label htmlFor="listing-image-url-input" className="sr-only">
                Or paste an image URL
              </label>
              <input
                id="listing-image-url-input"
                type="url"
                value={imageUrlDraft}
                onChange={(e) => setImageUrlDraft(e.target.value)}
                placeholder="Or paste an image path/URL (optional)"
                className="flex-1 h-10 px-3 rounded-xl glass-input text-xs text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="px-3.5 h-10 rounded-xl glass-button text-xs font-bold text-[#202020] hover:bg-[#76BFFF]/55 whitespace-nowrap"
              >
                Add Image URL
              </button>
            </div>
          )}

          <p className="text-xs text-[#555555]">
            Photos are uploaded cleanly and saved to your Firestore listing.
          </p>
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={submitting || uploading}
          className="px-6 py-3 min-h-[44px] rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] disabled:opacity-60 liquid-sheen"
        >
          {submitting ? 'Saving listing...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
