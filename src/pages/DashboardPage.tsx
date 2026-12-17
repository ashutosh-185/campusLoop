import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Edit3, MessageSquare, Package, Plus, Trash2 } from 'lucide-react';
import { CLASSIC_EASE, ClassicTextReveal } from '../components/MotionPrimitives';
import { SketchBorderBox, SketchHighlighter, SketchUnderline } from '../components/SketchPrimitives';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ChatMessage, Listing, ListingRequest, RequestStatus } from '../types/index';
import { canAccessRequestChat, formatCurrency } from '../utils/marketplaceLogic';
import { DashboardSidebar, type DashboardTab } from '../components/DashboardSidebar';
import { UserProfile } from '../components/UserProfile';
import { ProductGrid } from '../components/ProductGrid';
import { RequestCard } from '../components/RequestCard';
import { RequestChatPanel } from '../components/RequestChatPanel';
import { QuickEditListingModal } from '../components/QuickEditListingModal';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { ErrorMessage } from '../components/ErrorMessage';

export function DashboardPage() {
  const { user, authReady, setUser, logout } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as DashboardTab) || 'listings';
  const [activeTab, setActiveTab] = useState<DashboardTab>(initialTab);
  const [selectedChatId, setSelectedChatId] = useState<string>(searchParams.get('chat') || '');

  const [myListings, setMyListings] = useState<Listing[]>([]);
  const [favourites, setFavourites] = useState<Listing[]>([]);
  const [requests, setRequests] = useState<ListingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [quickEditTarget, setQuickEditTarget] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [updatingRequestId, setUpdatingRequestId] = useState<string | null>(null);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());

  const recordIncomingMessage = useCallback((message: ChatMessage) => {
    if (seenMessageIdsRef.current.has(message.id)) {
      return;
    }
    seenMessageIdsRef.current.add(message.id);
    setRequests((prev) =>
      prev.map((r) =>
        r.id === message.request_id
          ? {
              ...r,
              message_count: (r.message_count ?? 0) + 1,
              last_message: message.body,
              last_message_at: message.created_at,
            }
          : r,
      ),
    );
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [listingsRes, favRes, reqRes] = await Promise.all([
        api.getListings({ sellerId: user.id, status: 'all' }),
        api.getFavourites(),
        api.getRequests(),
      ]);
      setMyListings(listingsRes.listings);
      setFavourites(favRes.favourites);
      setRequests(reqRes.requests);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as DashboardTab | null;
    const paramChat = searchParams.get('chat');
    if (paramTab && paramTab !== activeTab) {
      setActiveTab(paramTab);
    }
    if (paramChat && paramChat !== selectedChatId) {
      setSelectedChatId(paramChat);
    }
  }, [searchParams, activeTab, selectedChatId]);

  useEffect(() => {
    if (!authReady || !user) return;
    let initialLoad = true;
    const prevStatuses = new Map<string, string>();

    const unsubscribe = api.subscribeToUserRequests(
      user.id,
      (liveRequests) => {
        if (!initialLoad) {
          for (const reqItem of liveRequests) {
            const oldStatus = prevStatuses.get(reqItem.id);
            if (
              oldStatus !== 'accepted' &&
              reqItem.status === 'accepted' &&
              reqItem.sender_id === user.id
            ) {
              showSuccess(
                `Request accepted for ${reqItem.listing_title || 'item'}! Chat is now unlocked.`,
              );
            }
          }
        }
        prevStatuses.clear();
        for (const reqItem of liveRequests) {
          prevStatuses.set(reqItem.id, reqItem.status);
        }
        initialLoad = false;
        setRequests(liveRequests);
      },
      () => {},
    );

    return () => unsubscribe();
  }, [authReady, user, showSuccess]);

  const selectTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleLogout = async () => {
    await logout();
    showSuccess('Signed out of CampusLoop.');
    navigate('/');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteListing(deleteTarget.id);
      setMyListings((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      showSuccess('Listing deleted.');
      setDeleteTarget(null);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to delete listing.');
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkStatus = async (listing: Listing, nextStatus: 'active' | 'sold') => {
    try {
      const res = await api.updateListing(listing.id, {
        title: listing.title,
        description: listing.description,
        category: listing.category,
        price: listing.price,
        original_price: listing.original_price,
        condition: listing.condition,
        listing_type: listing.listing_type,
        exchange_preferences: listing.exchange_preferences,
        image_urls: listing.image_urls,
        status: nextStatus,
      });
      setMyListings((prev) => prev.map((l) => (l.id === listing.id ? res.listing : l)));
      showSuccess(nextStatus === 'sold' ? 'Listing marked as sold.' : 'Listing reactivated.');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to update listing status.');
    }
  };

  const handleRemoveFavourite = async (item: Listing) => {
    try {
      await api.removeFavourite(item.id);
      setFavourites((prev) => prev.filter((f) => f.id !== item.id));
      showSuccess('Removed from favourites.');
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update favourites.');
    }
  };

  const handleUpdateRequestStatus = async (requestId: string, status: RequestStatus) => {
    setUpdatingRequestId(requestId);
    try {
      const res = await api.updateRequestStatus(requestId, status);
      setRequests((prev) => prev.map((r) => (r.id === requestId ? res.request : r)));
      if (status === 'accepted') {
        setSelectedChatId(requestId);
        showSuccess('Request accepted! Buyer–seller chat is now unlocked.');
      } else {
        showSuccess(`Request marked as ${status}.`);
      }
      if (status === 'completed' && user) {
        api
          .getListings({ sellerId: user.id, status: 'all' })
          .then((listingsRes) => setMyListings(listingsRes.listings))
          .catch(() => {});
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to update request.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const handleMessageAdded = useCallback(
    (_requestId: string, message: ChatMessage) => {
      recordIncomingMessage(message);
    },
    [recordIncomingMessage],
  );

  const handleRequestUpdated = useCallback((updated: ListingRequest) => {
    setRequests((prev) => prev.map((req) => (req.id === updated.id ? updated : req)));
  }, []);

  if (!user) return null;

  const activeListings = myListings.filter((l) => l.status === 'active');
  const closedListings = myListings.filter((l) => l.status !== 'active');
  const purchaseAndRentalRequests = requests.filter(
    (r) => r.request_type === 'purchase' || r.request_type === 'rental',
  );
  const exchangeRequests = requests.filter((r) => r.request_type === 'exchange');
  const chatRequests = requests.filter((r) => canAccessRequestChat(r.status));
  const activeChat =
    chatRequests.find((r) => r.id === selectedChatId) || chatRequests[0] || null;

  return (
    <div className="max-w-[1220px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-hand text-xl text-[#A78BFA] font-bold">Personal Studio</p>
          <ClassicTextReveal>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-[#202020]">
              <SketchHighlighter color="#FFD83D">
                <span className="relative inline-block">
                  Student Dashboard
                  <SketchUnderline className="w-40 h-2 mt-0.5" color="#202020" delay={0.2} />
                </span>
              </SketchHighlighter>
            </h1>
          </ClassicTextReveal>
          <p className="text-sm text-[#555555] mt-1.5">
            Manage your profile, campus listings, saved items, and buyer–seller deal chats.
          </p>
        </div>

        <Link
          to="/sell"
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl glass-button-ink liquid-sheen text-sm font-bold self-start whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>New Listing</span>
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={loadDashboard} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <DashboardSidebar
            activeTab={activeTab}
            onSelectTab={selectTab}
            onLogout={handleLogout}
            counts={{
              activeListings: activeListings.length,
              pendingRequests: purchaseAndRentalRequests.filter((r) => r.status === 'pending').length,
              pendingExchanges: exchangeRequests.filter((r) => r.status === 'pending').length,
              activeChats: chatRequests.filter((r) => r.status === 'accepted').length,
              favourites: favourites.length,
            }}
          />
        </div>

        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <LoadingSpinner label="Loading your sketchbook dashboard..." />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: CLASSIC_EASE }}
              >
                {activeTab === 'profile' && (
                  <UserProfile
                    user={user}
                    onUpdated={(updated) => setUser(updated)}
                    onSuccessMessage={(msg) => showSuccess(msg)}
                  />
                )}

                {activeTab === 'listings' && (
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-xl font-extrabold text-[#202020]">
                          Active Listings ({activeListings.length})
                        </h2>
                      </div>

                      {activeListings.length === 0 ? (
                        <div className="glass-panel rounded-2xl p-8 text-center space-y-3">
                          <p className="text-sm text-[#555555]">
                            You have no active listings right now.
                          </p>
                          <Link
                            to="/sell"
                            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl glass-button-ink text-xs font-bold"
                          >
                            Post your first item
                          </Link>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <AnimatePresence initial={false}>
                            {activeListings.map((item, idx) => (
                              <motion.div
                                key={item.id}
                                layout
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.24, ease: CLASSIC_EASE }}
                              >
                                <SketchBorderBox variant={idx} className="rounded-2xl" hoverAccent={false}>
                                  <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="flex items-center gap-4 min-w-0">
                                      <div className="w-16 h-14 rounded-xl bg-white/55 border border-white/85 overflow-hidden shrink-0 shadow-sm">
                                        {item.image_urls[0] && (
                                          <img
                                            src={item.image_urls[0]}
                                            alt={item.title}
                                            referrerPolicy="no-referrer"
                                            className="w-full h-full object-cover"
                                          />
                                        )}
                                      </div>
                                      <div className="min-w-0">
                                        <p className="text-xs text-[#555555] font-medium">
                                          {item.listing_type} · {item.condition} · {item.category}
                                        </p>
                                        <Link
                                          to={`/marketplace/${item.id}`}
                                          className="font-display text-base font-bold text-[#202020] hover:underline decoration-[#FF719C] truncate block transition-colors"
                                        >
                                          {item.title}
                                        </Link>
                                        <p className="font-mono text-sm font-bold text-[#202020] tabular-nums">
                                          {formatCurrency(item.price, item.listing_type)}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleMarkStatus(item, 'sold')}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-xl glass-button glass-tint-green text-xs font-bold text-[#202020] whitespace-nowrap"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Mark Sold</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setQuickEditTarget(item)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-xl glass-button-ink text-xs font-bold whitespace-nowrap"
                                      >
                                        <span>Photo &amp; Price</span>
                                      </button>
                                      <Link
                                        to={`/sell?edit=${item.id}`}
                                        aria-label={`Edit ${item.title}`}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-xl glass-button text-xs font-bold text-[#202020] whitespace-nowrap"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>Edit</span>
                                      </Link>
                                      <button
                                        type="button"
                                        onClick={() => setDeleteTarget(item)}
                                        aria-label={`Delete ${item.title}`}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[38px] rounded-xl glass-button glass-tint-pink text-xs font-bold text-[#202020] whitespace-nowrap"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Delete</span>
                                      </button>
                                    </div>
                                  </div>
                                </SketchBorderBox>
                              </motion.div>
                            ))}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>

                    {closedListings.length > 0 && (
                      <div className="space-y-3">
                        <h2 className="font-display text-lg font-extrabold text-[#202020]">
                          Sold &amp; Completed Items ({closedListings.length})
                        </h2>
                        <div className="space-y-3">
                          {closedListings.map((item) => (
                            <div
                              key={item.id}
                              className="glass-panel rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                              <div>
                                <span className="text-xs font-bold uppercase text-[#555555]">
                                  {item.status}
                                </span>
                                <h3 className="font-display text-base font-bold text-[#202020]">
                                  {item.title}
                                </h3>
                                <p className="font-mono text-xs text-[#555555] tabular-nums">
                                  {formatCurrency(item.price, item.listing_type)}
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                {item.status !== 'removed' && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkStatus(item, 'active')}
                                    className="px-3 py-1.5 min-h-[38px] rounded-xl glass-button text-xs font-bold text-[#202020] whitespace-nowrap"
                                  >
                                    Relist as Active
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(item)}
                                  className="px-3 py-1.5 min-h-[38px] rounded-xl glass-button glass-tint-pink text-xs font-bold text-[#202020] whitespace-nowrap"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'requests' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-extrabold text-[#202020]">
                      Purchase &amp; Rental Requests ({purchaseAndRentalRequests.length})
                    </h2>
                    {purchaseAndRentalRequests.length === 0 ? (
                      <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#555555]">
                        No purchase or rental requests yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {purchaseAndRentalRequests.map((req) => (
                          <RequestCard
                            key={req.id}
                            request={req}
                            currentUserId={user.id}
                            onUpdateStatus={handleUpdateRequestStatus}
                            updatingId={updatingRequestId}
                            onMessageAdded={handleMessageAdded}
                            onRequestUpdated={handleRequestUpdated}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'exchanges' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-xl font-extrabold text-[#202020]">
                        Exchange Requests ({exchangeRequests.length})
                      </h2>
                      <Link
                        to="/exchanges"
                        className="text-xs font-bold text-[#202020] underline decoration-[#A78BFA] decoration-2"
                      >
                        Open Exchange Hub
                      </Link>
                    </div>
                    {exchangeRequests.length === 0 ? (
                      <div className="glass-panel rounded-2xl p-8 text-center text-sm text-[#555555]">
                        No exchange requests yet.
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {exchangeRequests.map((req) => (
                          <RequestCard
                            key={req.id}
                            request={req}
                            currentUserId={user.id}
                            onUpdateStatus={handleUpdateRequestStatus}
                            updatingId={updatingRequestId}
                            onMessageAdded={handleMessageAdded}
                            onRequestUpdated={handleRequestUpdated}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'chats' && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-xl font-extrabold text-[#202020]">
                          Buyer &amp; Seller Deal Chats ({chatRequests.length})
                        </h2>
                        <p className="text-xs text-[#555555] mt-0.5">
                          Direct campus chat unlocks automatically once a request is accepted.
                        </p>
                      </div>
                    </div>

                    {chatRequests.length === 0 ? (
                      <div className="glass-panel liquid-iridescent-edge rounded-3xl p-10 text-center space-y-3">
                        <div className="w-11 h-11 rounded-xl glass-tint-blue border border-white/85 flex items-center justify-center mx-auto text-[#202020] shadow-sm">
                          <MessageSquare className="w-5 h-5" />
                        </div>
                        <h3 className="font-display text-base font-extrabold text-[#202020]">
                          No unlocked deal chats yet
                        </h3>
                        <p className="text-sm text-[#555555] max-w-md mx-auto">
                          When a seller accepts a purchase, rental, or exchange request, your private buyer–seller chat opens right here.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => selectTab('requests')}
                            className="px-4 py-2 min-h-[40px] rounded-xl glass-button text-xs font-bold text-[#202020]"
                          >
                            Check Pending Requests
                          </button>
                          <Link
                            to="/marketplace"
                            className="px-4 py-2 min-h-[40px] inline-flex items-center rounded-xl glass-button-ink liquid-sheen text-xs font-bold"
                          >
                            Browse Marketplace
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        {/* Conversation List */}
                        <div className="md:col-span-5 glass-panel rounded-2xl p-2.5 space-y-1.5">
                          {chatRequests.map((chatReq) => {
                            const isSelected = activeChat?.id === chatReq.id;
                            const isSeller = chatReq.receiver_id === user.id;
                            const partner = isSeller ? chatReq.sender_name : chatReq.receiver_name;
                            return (
                              <button
                                key={chatReq.id}
                                type="button"
                                onClick={() => {
                                  setSelectedChatId(chatReq.id);
                                  setSearchParams({ tab: 'chats', chat: chatReq.id });
                                }}
                                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 ${
                                  isSelected
                                    ? 'glass-button-ink shadow-md'
                                    : 'bg-white/50 border border-white/75 text-[#202020] hover:bg-white/75 hover:border-white'
                                }`}
                              >
                                <div className="w-11 h-11 rounded-xl bg-white/70 border border-white/85 overflow-hidden shrink-0 flex items-center justify-center text-[#555555]">
                                  {chatReq.listing_image ? (
                                    <img
                                      src={chatReq.listing_image}
                                      alt={chatReq.listing_title || 'Product'}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Package className="w-4 h-4 opacity-75" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-bold truncate">
                                      {partner || 'Campus Student'}
                                    </span>
                                    <span
                                      className={`text-[11px] capitalize font-bold shrink-0 ${
                                        isSelected
                                          ? 'text-[#FFD83D]'
                                          : chatReq.status === 'accepted'
                                            ? 'text-emerald-700'
                                            : 'text-[#555555]'
                                      }`}
                                    >
                                      {chatReq.status}
                                    </span>
                                  </div>
                                  <p className="font-display text-sm font-extrabold truncate">
                                    {chatReq.listing_title || 'Campus Item'}
                                  </p>
                                  <p
                                    className={`text-xs truncate ${
                                      isSelected ? 'text-[#F8F5ED]/80' : 'text-[#555555]'
                                    }`}
                                  >
                                    {chatReq.last_message || 'No messages yet — say hello!'}
                                  </p>
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {/* Active Chat Thread */}
                        <div className="md:col-span-7 space-y-3">
                          {activeChat && (
                            <>
                              <RequestChatPanel
                                request={activeChat}
                                currentUserId={user.id}
                                onMessageAdded={handleMessageAdded}
                                onRequestUpdated={handleRequestUpdated}
                              />
                              {activeChat.status === 'accepted' && (
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    disabled={updatingRequestId === activeChat.id}
                                    onClick={() => handleUpdateRequestStatus(activeChat.id, 'completed')}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl glass-button glass-tint-green liquid-sheen text-[#202020] text-xs font-bold disabled:opacity-60"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Mark Deal Completed</span>
                                  </button>
                                </div>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'favourites' && (
                  <div className="space-y-4">
                    <h2 className="font-display text-xl font-extrabold text-[#202020]">
                      Saved Favourites ({favourites.length})
                    </h2>
                    <ProductGrid
                      listings={favourites}
                      emptyTitle="No saved favourites yet"
                      emptyDescription="Tap the heart icon on any campus item to bookmark it here."
                      onToggleFavourite={handleRemoveFavourite}
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Listing"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title || ''}"? This cannot be undone.`}
        confirmLabel="Delete Listing"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      {quickEditTarget && (
        <QuickEditListingModal
          listing={quickEditTarget}
          onClose={() => setQuickEditTarget(null)}
          onSaved={(updated) => {
            setMyListings((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
            showSuccess('Product picture and price updated.');
          }}
        />
      )}
    </div>
  );
}
