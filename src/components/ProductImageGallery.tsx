import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Package, X, ZoomIn } from 'lucide-react';
import { CLASSIC_EASE, CLASSIC_SPRING, ClassicTiltFrame, MOTION_VARIANTS } from './MotionPrimitives';
import { SketchBorderBox, SketchTapeStrip } from './SketchPrimitives';

interface ProductImageGalleryProps {
  images: string[];
  title: string;
}

export function ProductImageGallery({ images, title }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedIndices, setFailedIndices] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const validImages = images.length > 0 ? images : [];
  const currentUrl = validImages[activeIndex];
  const hasCurrentImage = Boolean(currentUrl && !failedIndices[activeIndex]);

  const goPrev = useCallback(() => {
    if (validImages.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + validImages.length) % validImages.length);
  }, [validImages.length]);

  const goNext = useCallback(() => {
    if (validImages.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % validImages.length);
  }, [validImages.length]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      else if (e.key === 'ArrowLeft') goPrev();
      else if (e.key === 'ArrowRight') goNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  return (
    <div className="space-y-4">
      <ClassicTiltFrame maxTilt={1.8} className="relative rounded-2xl">
        <SketchTapeStrip
          tint="#78DCA0"
          angle="-2deg"
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-20"
        />
        <SketchBorderBox variant={0} className="rounded-2xl">
          <div className="group relative aspect-4/3 rounded-2xl glass-panel overflow-hidden flex items-center justify-center paper-image-well">
            <AnimatePresence mode="wait">
              {hasCurrentImage ? (
                <motion.img
                  key={`${currentUrl}-${activeIndex}`}
                  src={currentUrl}
                  alt={`${title} - view ${activeIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedIndices((prev) => ({ ...prev, [activeIndex]: true }))}
                  onClick={() => setLightboxOpen(true)}
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.99 }}
                  transition={{ duration: 0.34, ease: CLASSIC_EASE }}
                  className="w-full h-full object-cover cursor-zoom-in transition-transform duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <motion.div
                  key="gallery-fallback"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full h-full flex flex-col items-center justify-center bg-white/40 text-[#555555] p-8 text-center"
                >
                  <Package className="w-12 h-12 mb-3 text-[#555555]" />
                  <p className="text-sm font-bold text-[#202020]">{title}</p>
                  <p className="text-xs text-[#555555] mt-1">Campus product preview</p>
                </motion.div>
              )}
            </AnimatePresence>

            {hasCurrentImage && (
              <motion.button
                type="button"
                onClick={() => setLightboxOpen(true)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                transition={CLASSIC_SPRING}
                aria-label={`Inspect ${title} fullscreen`}
                className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-button text-xs font-bold text-[#202020]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Zoom</span>
              </motion.button>
            )}
          </div>
        </SketchBorderBox>
      </ClassicTiltFrame>

      {validImages.length > 1 && (
        <div className="grid grid-cols-5 gap-2.5">
          {validImages.map((url, index) => (
            <motion.button
              key={`${url}-${index}`}
              type="button"
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              transition={CLASSIC_SPRING}
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1} of ${title}`}
              className={`aspect-4/3 rounded-xl overflow-hidden border transition-all backdrop-blur-sm ${
                index === activeIndex
                  ? 'border-white ring-2 ring-[#FFD83D] shadow-md'
                  : 'border-white/60 opacity-75 hover:opacity-100 hover:border-white'
              }`}
            >
              <img
                src={url}
                alt={`${title} thumbnail ${index + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </motion.button>
          ))}
        </div>
      )}

      {/* Frosted Liquid Glass Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && hasCurrentImage && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`${title} enlarged photo preview`}
            {...MOTION_VARIANTS.modalOverlay}
            onClick={() => setLightboxOpen(false)}
            className="fixed inset-0 z-50 bg-[#202020]/55 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-8"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl flex items-center justify-between mb-3 text-xs text-[#F8F5ED]"
            >
              <span className="font-display text-sm font-bold text-[#F8F5ED] truncate pr-4">
                {title}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                {validImages.length > 1 && (
                  <span className="font-mono tabular-nums text-[#F8F5ED]">
                    {activeIndex + 1} / {validImages.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setLightboxOpen(false)}
                  aria-label="Close enlarged photo"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-xl glass-button text-[#202020]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <motion.div
              onClick={(e) => e.stopPropagation()}
              {...MOTION_VARIANTS.modalPanel}
              className="relative w-full max-w-4xl max-h-[75vh] rounded-3xl overflow-hidden glass-modal liquid-iridescent-edge flex items-center justify-center"
            >
              <img
                src={currentUrl}
                alt={`${title} - enlarged view ${activeIndex + 1}`}
                referrerPolicy="no-referrer"
                className="w-full max-h-[75vh] object-contain"
              />

              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl glass-button text-[#202020] flex items-center justify-center"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl glass-button text-[#202020] flex items-center justify-center"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </motion.div>

            {validImages.length > 1 && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center justify-center gap-2 mt-4 overflow-x-auto max-w-full py-1"
              >
                {validImages.map((url, idx) => (
                  <button
                    key={`lb-${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select photo ${idx + 1}`}
                    className={`w-14 h-11 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                      idx === activeIndex
                        ? 'border-[#FFD83D] scale-105'
                        : 'border-white/45 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
