import { useState } from 'react';
import { motion } from 'motion/react';
import { ShieldCheck } from 'lucide-react';
import { ErrorMessage } from './ErrorMessage';

interface LoginFormProps {
  onGoogleSignIn: () => Promise<void>;
}

export function LoginForm({ onGoogleSignIn }: LoginFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleClick = async () => {
    setError('');
    setSubmitting(true);
    try {
      await onGoogleSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (msg.includes('popup-closed-by-user')) {
        setError('Sign-in popup was closed before completing login. Please try again.');
      } else if (msg.includes('popup-blocked')) {
        setError('Browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <ErrorMessage message={error} />

      <div className="rounded-2xl glass-tint-green border border-white/85 p-4 space-y-2 text-xs text-[#555555]">
        <div className="flex items-center gap-2 text-[#202020] font-bold">
          <ShieldCheck className="w-4 h-4 text-[#202020]" />
          <span>Synced with Cloud Database</span>
        </div>
        <p className="leading-relaxed">
          All your listings, picture &amp; price edits, saved favourites, and buyer–seller chats are saved securely in Firestore across devices. Any personal Gmail or college Google account works.
        </p>
      </div>

      <motion.button
        type="button"
        disabled={submitting}
        whileTap={{ scale: 0.985 }}
        onClick={handleGoogleClick}
        className="w-full h-12 px-4 rounded-xl glass-button-ink text-sm font-bold hover:bg-[#FFD83D] hover:text-[#202020] disabled:opacity-60 liquid-sheen inline-flex items-center justify-center gap-3"
      >
        <span className="w-6 h-6 rounded-full bg-[#F8F5ED] text-[#202020] border border-white/90 font-bold text-xs flex items-center justify-center shrink-0">
          G
        </span>
        <span>{submitting ? 'Connecting Google Account...' : 'Continue with Google'}</span>
      </motion.button>
    </div>
  );
}
