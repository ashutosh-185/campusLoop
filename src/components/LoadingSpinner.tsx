import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-[#555555]" role="status">
      <div className="w-12 h-12 rounded-2xl glass-tint-yellow border border-white/90 flex items-center justify-center paper-shadow">
        <Loader2 className="w-5 h-5 animate-spin text-[#202020]" />
      </div>
      <p className="font-hand text-xl text-[#202020] font-bold">{label}</p>
    </div>
  );
}
