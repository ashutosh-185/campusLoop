import type { ReactNode } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingSpinner label="Verifying admin privileges..." />;
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (user.role !== 'admin') {
    return (
      <div className="max-w-lg mx-auto my-20 bg-[#FFFFFF] border-2 border-[#202020] rounded-2xl p-8 text-center space-y-4 paper-shadow-lg">
        <div className="w-12 h-12 rounded-xl bg-[#FF719C]/25 border-2 border-[#202020] text-[#202020] flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <span className="font-hand text-xl font-bold text-[#555555] block">Restricted Folio</span>
        <h2 className="font-display text-2xl font-extrabold text-[#202020]">Admin Access Required</h2>
        <p className="text-sm text-[#555555]">
          This moderation workspace is restricted to authorized campus administrators.
        </p>
        <Link
          to="/marketplace"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border-2 border-[#202020] bg-[#202020] text-[#F8F5ED] text-sm font-bold hover:bg-[#FF719C] hover:text-[#202020] paper-shadow-sm transition-colors"
        >
          Return to Marketplace
        </Link>
      </div>
    );
  }

  return <>{children}</>;
}
