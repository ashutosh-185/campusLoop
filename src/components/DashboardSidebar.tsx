import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Heart,
  LogOut,
  MessageSquare,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { CLASSIC_SPRING } from './MotionPrimitives';
import { SketchBorderBox } from './SketchPrimitives';

export type DashboardTab =
  | 'profile'
  | 'listings'
  | 'requests'
  | 'exchanges'
  | 'chats'
  | 'favourites';

interface DashboardSidebarProps {
  activeTab: DashboardTab;
  onSelectTab: (tab: DashboardTab) => void;
  onLogout: () => void;
  counts: {
    activeListings: number;
    pendingRequests: number;
    pendingExchanges: number;
    activeChats: number;
    favourites: number;
  };
}

export function DashboardSidebar({
  activeTab,
  onSelectTab,
  onLogout,
  counts,
}: DashboardSidebarProps) {
  const items: Array<{
    id: DashboardTab;
    label: string;
    icon: typeof User;
    count?: number;
  }> = [
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'listings', label: 'My Listings', icon: Package, count: counts.activeListings },
    { id: 'requests', label: 'Purchase & Rentals', icon: ShoppingBag, count: counts.pendingRequests },
    { id: 'exchanges', label: 'Exchange Requests', icon: ArrowLeftRight, count: counts.pendingExchanges },
    { id: 'chats', label: 'Deal Chats', icon: MessageSquare, count: counts.activeChats },
    { id: 'favourites', label: 'Favorites', icon: Heart, count: counts.favourites },
  ];

  return (
    <SketchBorderBox variant={1} className="rounded-2xl" hoverAccent={false}>
      <aside className="glass-panel rounded-2xl p-3 space-y-1 h-fit liquid-iridescent-edge">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative w-full flex items-center justify-between gap-3 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-bold transition-colors ${
                active
                  ? 'text-[#F8F5ED]'
                  : 'text-[#555555] hover:bg-[#FFD83D]/25 hover:text-[#202020]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="dashboard-active-tab"
                  transition={CLASSIC_SPRING}
                  className="absolute inset-0 rounded-xl glass-button-ink"
                />
              )}
              <span className="relative z-10 flex items-center gap-2.5">
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {item.count !== undefined && item.count > 0 && (
                <span
                  className={`relative z-10 font-mono text-xs tabular-nums ${
                    active ? 'text-[#FFD83D]' : 'text-[#202020]'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}

        <div className="pt-2 mt-2 border-t border-[#202020]/10">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[42px] rounded-xl text-sm font-bold text-[#202020] hover:bg-[#FF719C]/35 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </SketchBorderBox>
  );
}
