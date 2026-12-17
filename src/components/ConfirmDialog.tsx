import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_VARIANTS } from './MotionPrimitives';
import { SketchTapeStrip } from './SketchPrimitives';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open || loading) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          {...MOTION_VARIANTS.modalOverlay}
          onClick={() => {
            if (!loading) onCancel();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#202020]/45 backdrop-blur-sm p-4"
        >
          <motion.div
            {...MOTION_VARIANTS.modalPanel}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl glass-modal liquid-iridescent-edge p-6 space-y-4"
          >
            <SketchTapeStrip tint="#FF719C" angle="-1.5deg" className="absolute -top-2.5 left-1/2 -translate-x-1/2" />
            <h3 id="confirm-dialog-title" className="font-display text-lg font-extrabold text-[#202020]">
              {title}
            </h3>
            <p className="text-sm text-[#555555] leading-relaxed">{description}</p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={loading}
                onClick={onCancel}
                className="px-4 py-2 text-sm font-bold rounded-xl glass-button text-[#202020]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={onConfirm}
                className={`px-4 py-2 text-sm font-bold rounded-xl transition-colors ${
                  destructive
                    ? 'glass-button glass-tint-pink text-[#202020] hover:bg-rose-500 hover:text-white'
                    : 'glass-button-ink hover:bg-[#FFD83D] hover:text-[#202020]'
                } disabled:opacity-60`}
              >
                {loading ? 'Processing...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
