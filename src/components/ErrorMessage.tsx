import { AlertTriangle } from 'lucide-react';

function formatReadableMessage(raw: string): string {
  if (!raw) return '';
  try {
    const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.toLowerCase().includes('quota exceeded')) {
        return 'Daily database quota exceeded. Please try again after midnight Pacific.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return `Permission denied while trying to ${parsed.operationType || 'access'} ${parsed.path || 'database'}. Please check your sign-in status.`;
      }
      return parsed.error;
    }
  } catch {
    // Plain text message
  }
  return raw;
}

export function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const readable = formatReadableMessage(message);
  if (!readable) return null;
  return (
    <div
      role="alert"
      className="rounded-2xl glass-tint-pink border border-white/85 px-4 py-3.5 text-sm text-[#202020] flex items-center justify-between gap-4 paper-shadow-sm"
    >
      <div className="flex items-start gap-2.5 font-medium">
        <AlertTriangle className="w-4 h-4 text-[#202020] shrink-0 mt-0.5" />
        <span>{readable}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 text-xs font-bold rounded-xl glass-button text-[#202020] hover:bg-[#FFD83D]/70 shrink-0 transition-colors"
        >
          Retry
        </button>
      )}
    </div>
  );
}
