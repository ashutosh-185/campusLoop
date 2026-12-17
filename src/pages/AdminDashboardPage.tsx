import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { AdminStats, Listing, ListingReport, UserProfile } from '../types/index';
import { formatCurrency } from '../utils/marketplaceLogic';
import {
  CLASSIC_EASE,
  CLASSIC_SPRING,
  ClassicCountUp,
  ClassicTextReveal,
  SpotlightCard,
} from '../components/MotionPrimitives';
import { SketchBorderBox, SketchHighlighter, SketchUnderline } from '../components/SketchPrimitives';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';

type AdminTab = 'reports' | 'listings' | 'users';

export function AdminDashboardPage() {
  const { showSuccess, showError } = useToast();
  const [tab, setTab] = useState<AdminTab>('reports');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<ListingReport[]>([]);
  const [listings, setListings] = useState<Listing[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, repRes, listRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminReports(),
        api.getAdminListings(),
        api.getAdminUsers(),
      ]);
      setStats(statsRes.stats);
      setReports(repRes.reports);
      setListings(listRes.listings);
      setUsers(usersRes.users);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleResolveReport = async (
    reportId: string,
    status: 'resolved' | 'dismissed',
    removeListing: boolean,
  ) => {
    try {
      await api.resolveReport(reportId, status, removeListing);
      showSuccess(removeListing ? 'Listing removed and report resolved.' : `Report ${status}.`);
      loadAdminData();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update report.');
    }
  };

  const handleModerateListing = async (listingId: string, status: 'active' | 'removed') => {
    try {
      await api.moderateListing(listingId, status);
      showSuccess(status === 'removed' ? 'Listing removed from marketplace.' : 'Listing restored.');
      loadAdminData();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to moderate listing.');
    }
  };

  const handleToggleSuspend = async (target: UserProfile) => {
    try {
      await api.toggleUserSuspension(target.id, !target.is_suspended);
      showSuccess(
        !target.is_suspended ? `${target.full_name} suspended.` : `${target.full_name} reinstated.`,
      );
      loadAdminData();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update user status.');
    }
  };

  if (loading) return <LoadingSpinner label="Loading campus moderation ledger..." />;

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'reports', label: `Reported Products (${reports.length})` },
    { id: 'listings', label: `All Listings (${listings.length})` },
    { id: 'users', label: `Users (${users.length})` },
  ];

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <p className="font-hand text-xl text-[#FF719C] font-bold">Campus Moderation Ledger</p>
        <ClassicTextReveal>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
            <SketchHighlighter color="#76BFFF">
              <span className="relative inline-block">
                Admin Moderation Console
                <SketchUnderline className="w-48 h-2 mt-0.5" color="#202020" delay={0.2} />
              </span>
            </SketchHighlighter>
          </h1>
        </ClassicTextReveal>
        <p className="text-sm text-[#555555] mt-1.5">
          Monitor marketplace health, review flagged listings, and manage student accounts.
        </p>
      </div>

      <ErrorMessage message={error} onRetry={loadAdminData} />

      {/* Marketplace Statistics */}
      {stats && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SpotlightCard className="rounded-2xl" hoverLift={-3}>
            <SketchBorderBox variant={0} className="rounded-2xl h-full" hoverAccent={false}>
              <div className="glass-tint-blue rounded-2xl border border-white/85 p-5 h-full paper-shadow transition-shadow duration-200">
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">Registered Users</p>
                <p className="font-mono text-2xl font-extrabold text-[#202020] tabular-nums mt-1">
                  <ClassicCountUp value={stats.totalUsers} />
                </p>
                <p className="text-xs text-[#555555] mt-1">
                  {stats.suspendedUsers} suspended
                </p>
              </div>
            </SketchBorderBox>
          </SpotlightCard>
          <SpotlightCard className="rounded-2xl" hoverLift={-3}>
            <SketchBorderBox variant={1} className="rounded-2xl h-full" hoverAccent={false}>
              <div className="glass-tint-green rounded-2xl border border-white/85 p-5 h-full paper-shadow transition-shadow duration-200">
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">Active Listings</p>
                <p className="font-mono text-2xl font-extrabold text-[#202020] tabular-nums mt-1">
                  <ClassicCountUp value={stats.activeListings} />
                </p>
                <p className="text-xs text-[#555555] mt-1">
                  of {stats.totalListings} total
                </p>
              </div>
            </SketchBorderBox>
          </SpotlightCard>
          <SpotlightCard className="rounded-2xl" hoverLift={-3}>
            <SketchBorderBox variant={2} className="rounded-2xl h-full" hoverAccent={false}>
              <div className="glass-tint-yellow rounded-2xl border border-white/85 p-5 h-full paper-shadow transition-shadow duration-200">
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">Open Reports</p>
                <p className="font-mono text-2xl font-extrabold text-[#202020] tabular-nums mt-1">
                  <ClassicCountUp value={stats.openReports} />
                </p>
                <p className="text-xs text-[#555555] mt-1">Requires moderation</p>
              </div>
            </SketchBorderBox>
          </SpotlightCard>
          <SpotlightCard className="rounded-2xl" hoverLift={-3}>
            <SketchBorderBox variant={3} className="rounded-2xl h-full" hoverAccent={false}>
              <div className="glass-tint-purple rounded-2xl border border-white/85 p-5 h-full paper-shadow transition-shadow duration-200">
                <p className="text-xs font-bold uppercase tracking-wider text-[#555555]">Student Requests</p>
                <p className="font-mono text-2xl font-extrabold text-[#202020] tabular-nums mt-1">
                  <ClassicCountUp value={stats.totalRequests} />
                </p>
                <p className="text-xs text-[#555555] mt-1">
                  {stats.completedTransactions} completed deals
                </p>
              </div>
            </SketchBorderBox>
          </SpotlightCard>
        </section>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-white/50 border border-white/85 backdrop-blur-sm rounded-2xl w-fit shadow-sm">
        {tabs.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative px-4 py-2 min-h-[40px] rounded-xl text-sm font-bold transition-colors whitespace-nowrap ${
                active ? 'text-[#F8F5ED]' : 'text-[#555555] hover:text-[#202020]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="admin-active-tab"
                  transition={CLASSIC_SPRING}
                  className="absolute inset-0 rounded-xl glass-button-ink"
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.24, ease: CLASSIC_EASE }}
        >
          {tab === 'reports' && (
            <section className="space-y-3">
              {reports.length === 0 ? (
                <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#555555]">
                  No reported listings in the queue.
                </div>
              ) : (
                reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#555555]">
                        <span className="font-bold text-[#202020]">{rep.reason}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize font-bold px-2.5 py-0.5 rounded-lg glass-tint-yellow border border-white/85 text-[#202020]">
                          {rep.status}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Reported by {rep.reporter_name}</span>
                      </div>
                      <h3 className="font-display text-base font-extrabold text-[#202020]">
                        {rep.listing_title} (Seller: {rep.seller_name})
                      </h3>
                      {rep.description && (
                        <p className="text-sm text-[#555555]">{rep.description}</p>
                      )}
                    </div>

                    {rep.status === 'open' && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.id, 'resolved', true)}
                          className="px-3.5 py-2 min-h-[38px] rounded-xl glass-button glass-tint-pink text-[#202020] text-xs font-bold whitespace-nowrap"
                        >
                          Remove Listing
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResolveReport(rep.id, 'dismissed', false)}
                          className="px-3.5 py-2 min-h-[38px] rounded-xl glass-button text-xs font-bold text-[#202020] whitespace-nowrap"
                        >
                          Dismiss Report
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
          )}

          {tab === 'listings' && (
            <div className="glass-panel liquid-iridescent-edge rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/60 border-b border-white/85 text-xs font-bold text-[#202020] uppercase">
                  <tr>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Seller</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4 text-right">Price</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202020]/10">
                  {listings.map((item) => (
                    <tr key={item.id} className="hover:bg-[#FFD83D]/15 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#202020]">
                        <Link to={`/marketplace/${item.id}`} className="hover:underline decoration-[#FF719C] transition-colors">
                          {item.title}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-[#555555]">{item.seller?.full_name}</td>
                      <td className="py-3 px-4 text-[#555555]">{item.listing_type}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#202020]">
                        {formatCurrency(item.price, item.listing_type)}
                      </td>
                      <td className="py-3 px-4 capitalize font-bold text-[#202020]">{item.status}</td>
                      <td className="py-3 px-4 text-right">
                        {item.status !== 'removed' ? (
                          <button
                            type="button"
                            onClick={() => handleModerateListing(item.id, 'removed')}
                            className="px-3 py-1.5 min-h-[36px] rounded-xl glass-button glass-tint-pink text-xs font-bold text-[#202020] whitespace-nowrap"
                          >
                            Remove
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleModerateListing(item.id, 'active')}
                            className="px-3 py-1.5 min-h-[36px] rounded-xl glass-button glass-tint-green text-xs font-bold text-[#202020] whitespace-nowrap"
                          >
                            Restore
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'users' && (
            <div className="glass-panel liquid-iridescent-edge rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/60 border-b border-white/85 text-xs font-bold text-[#202020] uppercase">
                  <tr>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Account State</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#202020]/10">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#FFD83D]/15 transition-colors">
                      <td className="py-3 px-4 font-bold text-[#202020]">{u.full_name}</td>
                      <td className="py-3 px-4 text-[#555555] font-mono text-xs">{u.email}</td>
                      <td className="py-3 px-4 text-[#555555]">
                        {u.department} ({u.study_year})
                      </td>
                      <td className="py-3 px-4 capitalize text-[#202020]">{u.role}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg border border-white/85 text-xs font-bold ${
                            u.is_suspended ? 'glass-tint-pink text-[#202020]' : 'glass-tint-green text-[#202020]'
                          }`}
                        >
                          {u.is_suspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {u.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u)}
                            className={`px-3 py-1.5 min-h-[36px] rounded-xl glass-button text-xs font-bold text-[#202020] whitespace-nowrap ${
                              u.is_suspended ? 'glass-tint-green' : 'glass-tint-pink'
                            }`}
                          >
                            {u.is_suspended ? 'Reinstate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
