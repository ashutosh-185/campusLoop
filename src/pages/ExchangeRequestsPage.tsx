import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeftRight } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ChatMessage, Listing, ListingRequest, RequestStatus } from '../types/index';
import { formatCurrency } from '../utils/marketplaceLogic';
import { CLASSIC_EASE, CLASSIC_SPRING, ClassicTextReveal } from '../components/MotionPrimitives';
import { SketchBorderBox, SketchHighlighter, SketchTapeStrip, SketchUnderline } from '../components/SketchPrimitives';
import { RequestCard } from '../components/RequestCard';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';

export function ExchangeRequestsPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [requests, setRequests] = useState<ListingRequest[]>([]);
  const [targetListings, setTargetListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | RequestStatus>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [selectedTargetId, setSelectedTargetId] = useState('');
  const [selectedOfferedId, setSelectedOfferedId] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [reqRes, allListingsRes] = await Promise.all([
        api.getRequests('exchange'),
        api.getListings({ status: 'active' }),
      ]);
      setRequests(reqRes.requests);

      const mine = allListingsRes.listings.filter((l) => l.seller_id === user.id);
      const others = allListingsRes.listings.filter((l) => l.seller_id !== user.id);

      setMyListings(mine);
      setTargetListings(others);

      if (others[0] && !selectedTargetId) setSelectedTargetId(others[0].id);
      if (mine[0] && !selectedOfferedId) setSelectedOfferedId(mine[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load exchange requests.');
    } finally {
      setLoading(false);
    }
  }, [user, selectedOfferedId, selectedTargetId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateExchange = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTargetId || !selectedOfferedId) {
      showError('Please select both the item you want and the item you are offering.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.createRequest({
        listing_id: selectedTargetId,
        request_type: 'exchange',
        offered_listing_id: selectedOfferedId,
        message: message.trim(),
      });
      setRequests((prev) => [res.request, ...prev]);
      setMessage('');
      showSuccess('Exchange proposal sent!');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to send exchange proposal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (requestId: string, status: RequestStatus) => {
    setUpdatingId(requestId);
    try {
      const res = await api.updateRequestStatus(requestId, status);
      setRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
      showSuccess(
        status === 'accepted'
          ? 'Exchange accepted! Direct chat is now unlocked.'
          : `Exchange marked as ${status}.`,
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update exchange status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleMessageAdded = useCallback((requestId: string, msg: ChatMessage) => {
    setRequests((prev) =>
      prev.map((r) =>
        r.id === requestId
          ? {
              ...r,
              message_count: (r.message_count ?? 0) + 1,
              last_message: msg.body,
              last_message_at: msg.created_at,
            }
          : r,
      ),
    );
  }, []);

  const handleRequestUpdated = useCallback((updated: ListingRequest) => {
    setRequests((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }, []);

  if (!user) return null;

  const filteredRequests =
    statusFilter === 'all'
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  const selectClass =
    'w-full h-11 px-3 rounded-xl glass-input text-sm text-[#202020] focus:outline-none';

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div>
        <p className="font-hand text-xl text-[#A78BFA] font-bold">Campus Barter Folio</p>
        <ClassicTextReveal>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
            <SketchHighlighter color="#A78BFA">
              <span className="relative inline-block">
                Student Exchange Hub
                <SketchUnderline className="w-44 h-2 mt-0.5" color="#202020" delay={0.2} />
              </span>
            </SketchHighlighter>
          </h1>
        </ClassicTextReveal>
        <p className="text-sm text-[#555555] mt-1.5">
          Propose item-for-item barters with peers and manage incoming exchange offers.
        </p>
      </div>

      <ErrorMessage message={error} onRetry={loadData} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Propose New Exchange */}
        <div className="lg:col-span-5 relative">
          <SketchTapeStrip
            tint="#A78BFA"
            angle="-1.5deg"
            className="hidden sm:block absolute -top-2.5 left-8 z-20"
          />
          <SketchBorderBox variant={0} className="rounded-3xl" hoverAccent={false}>
            <section className="glass-panel liquid-iridescent-edge rounded-3xl p-6 space-y-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl glass-tint-purple border border-white/85 flex items-center justify-center text-[#202020] shadow-sm">
                  <ArrowLeftRight className="w-4 h-4" />
                </div>
                <h2 className="font-display text-lg font-extrabold text-[#202020]">
                  Propose an Exchange
                </h2>
              </div>

              {myListings.length === 0 ? (
                <div className="rounded-2xl glass-card p-4 text-sm text-[#555555] space-y-3">
                  <p>
                    Post at least one active item of your own so you can offer it in a campus barter.
                  </p>
                  <Link
                    to="/sell"
                    className="inline-flex items-center px-4 py-2 min-h-[40px] rounded-xl glass-button-ink liquid-sheen text-xs font-bold"
                  >
                    Create a Listing
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleCreateExchange} className="space-y-4">
                  <div>
                    <label htmlFor="exchange-target" className="block text-sm font-bold text-[#202020] mb-1.5">
                      Item You Want
                    </label>
                    <select
                      id="exchange-target"
                      value={selectedTargetId}
                      onChange={(e) => setSelectedTargetId(e.target.value)}
                      className={selectClass}
                    >
                      {targetListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({formatCurrency(item.price, item.listing_type)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="exchange-offer" className="block text-sm font-bold text-[#202020] mb-1.5">
                      Your Item to Offer
                    </label>
                    <select
                      id="exchange-offer"
                      value={selectedOfferedId}
                      onChange={(e) => setSelectedOfferedId(e.target.value)}
                      className={selectClass}
                    >
                      {myListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({formatCurrency(item.price, item.listing_type)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="exchange-message" className="block text-sm font-bold text-[#202020] mb-1.5">
                      Optional Message
                    </label>
                    <textarea
                      id="exchange-message"
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Propose a campus meetup spot or add condition details..."
                      className="w-full p-3 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || targetListings.length === 0}
                    className="w-full h-11 rounded-xl glass-button-ink liquid-sheen text-sm font-bold disabled:opacity-60"
                  >
                    {submitting ? 'Sending proposal...' : 'Send Exchange Request'}
                  </button>
                </form>
              )}
            </section>
          </SketchBorderBox>
        </div>

        {/* Exchange Requests List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold text-[#202020]">
              Your Exchange Activity
            </h2>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-white/50 border border-white/85 backdrop-blur-sm rounded-2xl shadow-sm">
              {(['all', 'pending', 'accepted', 'rejected', 'completed'] as const).map((status) => {
                const active = statusFilter === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`relative px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-bold capitalize transition-colors ${
                      active ? 'text-[#F8F5ED]' : 'text-[#555555] hover:text-[#202020]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="exchange-status-pill"
                        transition={CLASSIC_SPRING}
                        className="absolute inset-0 rounded-xl glass-button-ink"
                      />
                    )}
                    <span className="relative z-10">{status}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading exchange activity..." />
          ) : filteredRequests.length === 0 ? (
            <div className="glass-panel rounded-2xl p-10 text-center text-sm text-[#555555]">
              No exchange requests match this filter.
            </div>
          ) : (
            <div className="space-y-4">
              <AnimatePresence initial={false}>
                {filteredRequests.map((req) => (
                  <motion.div
                    key={req.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: CLASSIC_EASE }}
                  >
                    <RequestCard
                      request={req}
                      currentUserId={user.id}
                      onUpdateStatus={handleUpdateStatus}
                      updatingId={updatingId}
                      onMessageAdded={handleMessageAdded}
                      onRequestUpdated={handleRequestUpdated}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
