import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Lock, MessageSquare, Package, Send, Wifi, WifiOff } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { ChatMessage, ListingRequest } from '../types/index';
import {
  canAccessRequestChat,
  canSendRequestChatMessage,
  formatCurrency,
  mergeChatMessageIdempotent,
  validateChatMessage,
} from '../utils/marketplaceLogic';
import { CLASSIC_EASE } from './MotionPrimitives';

interface RequestChatPanelProps {
  request: ListingRequest;
  currentUserId: string;
  onMessageAdded?: (requestId: string, message: ChatMessage) => void;
  onRequestUpdated?: (updated: ListingRequest) => void;
  compact?: boolean;
}

const QUICK_PROMPTS = [
  'Can we meet at the Central Library steps?',
  'Is 4:30 PM today convenient for pickup?',
  'Could you confirm the item condition and pickup spot?',
];

export function RequestChatPanel({
  request,
  currentUserId,
  onMessageAdded,
  compact = false,
}: RequestChatPanelProps) {
  const inputId = useId();
  const { authReady } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'connecting' | 'live' | 'offline'>('connecting');

  const listRef = useRef<HTMLDivElement | null>(null);
  const onMessageAddedRef = useRef(onMessageAdded);
  onMessageAddedRef.current = onMessageAdded;
  const knownIdsRef = useRef<Set<string>>(new Set());

  const isSeller = request.receiver_id === currentUserId;
  const partnerName = isSeller
    ? request.sender_name || 'Buyer'
    : request.receiver_name || 'Seller';
  const partnerRoleLabel = isSeller ? 'Buyer' : 'Seller';
  const chatUnlocked = canAccessRequestChat(request.status);
  const canSend = canSendRequestChatMessage(request.status);

  useEffect(() => {
    setMessages([]);
    setError('');
    knownIdsRef.current = new Set();

    if (!chatUnlocked || !authReady || !currentUserId) {
      setLoading(false);
      setSyncStatus('offline');
      return;
    }

    setLoading(true);
    setSyncStatus('connecting');

    let isFirstSnapshot = true;
    const unsubscribe = api.subscribeToRequestMessages(
      request.id,
      (incomingList) => {
        setMessages((prev) => {
          let next = isFirstSnapshot ? [] : [...prev];
          for (const msg of incomingList) {
            if (!isFirstSnapshot && !knownIdsRef.current.has(msg.id)) {
              onMessageAddedRef.current?.(request.id, msg);
            }
            knownIdsRef.current.add(msg.id);
            next = mergeChatMessageIdempotent(next, msg);
          }
          return next;
        });
        isFirstSnapshot = false;
        setSyncStatus('live');
        setLoading(false);
      },
      (err) => {
        setSyncStatus('offline');
        setLoading(false);
        setError(err instanceof Error ? err.message : 'Unable to connect to live chat.');
      },
    );

    return () => {
      unsubscribe();
    };
  }, [request.id, chatUnlocked, authReady, currentUserId]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const handleDraftChange = (val: string) => {
    setDraft(val);
    if (error) setError('');
  };

  const sendMessageText = async (rawText: string) => {
    const validation = validateChatMessage(rawText);
    if (!validation.valid) {
      setError(validation.error || 'Please enter a message.');
      return;
    }
    if (!canSend) return;

    setSending(true);
    setError('');

    try {
      const res = await api.sendRequestMessage(request.id, validation.cleaned);
      knownIdsRef.current.add(res.message.id);
      setMessages((prev) => mergeChatMessageIdempotent(prev, res.message));
      onMessageAddedRef.current?.(request.id, res.message);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await sendMessageText(draft);
  };

  if (!chatUnlocked) {
    return (
      <div className="rounded-2xl glass-panel p-4 flex items-center gap-3 text-xs font-medium text-[#555555]">
        <Lock className="w-4 h-4 text-[#202020] shrink-0" />
        <span>
          {request.status === 'rejected'
            ? 'This request was declined, so chat is unavailable.'
            : isSeller
              ? 'Accept this request to unlock direct chat with the buyer.'
              : 'Chat with the seller unlocks as soon as your request is accepted.'}
        </span>
      </div>
    );
  }

  return (
    <div
      data-testid={`chat-panel-${request.id}`}
      className="rounded-2xl glass-panel liquid-iridescent-edge overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="bg-white/60 backdrop-blur-md border-b border-white/85 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-3">
          {!compact && (
            <div className="w-10 h-10 rounded-xl bg-white/65 border border-white/85 overflow-hidden shrink-0 flex items-center justify-center text-[#555555]">
              {request.listing_image ? (
                <img
                  src={request.listing_image}
                  alt={request.listing_title || 'Product'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <Package className="w-4 h-4" />
              )}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-[#555555]">
              <span className="font-bold text-[#202020]">{partnerName}</span>
              <span aria-hidden="true">·</span>
              <span>{partnerRoleLabel}</span>
              {request.listing_price !== undefined && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums text-[#202020] glass-tint-yellow px-1.5 rounded-md font-bold">
                    {formatCurrency(request.listing_price, request.listing_type)}
                  </span>
                </>
              )}
            </div>
            <Link
              to={`/marketplace/${request.listing_id}`}
              className="font-display text-sm font-extrabold text-[#202020] hover:underline decoration-[#FF719C] truncate block transition-colors"
            >
              {request.listing_title || 'Campus Product'}
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold shrink-0">
          {request.status === 'completed' ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg glass-tint-blue border border-white/85 text-[#202020]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Deal Completed</span>
            </span>
          ) : syncStatus === 'live' ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg glass-tint-green border border-white/85 text-[#202020]">
              <Wifi className="w-3.5 h-3.5" />
              <span>Live Chat</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[#555555]">
              <WifiOff className="w-3.5 h-3.5" />
              <span>{syncStatus === 'connecting' ? 'Connecting...' : 'Offline'}</span>
            </span>
          )}
        </div>
      </div>

      {/* Messages Feed */}
      <div
        ref={listRef}
        className={`p-4 space-y-3 overflow-y-auto bg-white/20 ${
          compact ? 'max-h-72 min-h-[180px]' : 'h-[380px]'
        }`}
      >
        {loading ? (
          <p className="text-xs text-[#555555] text-center py-8">Loading conversation...</p>
        ) : messages.length === 0 ? (
          <div className="py-6 text-center space-y-3">
            <div className="w-10 h-10 rounded-xl glass-tint-yellow border border-white/85 flex items-center justify-center mx-auto text-[#202020]">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <p className="text-sm font-bold text-[#202020]">
                Request accepted — start coordinating!
              </p>
              <p className="text-xs text-[#555555]">
                Message {partnerName} to agree on a safe campus meetup spot and handover time.
              </p>
            </div>
            {canSend && (
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <motion.button
                    key={prompt}
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => sendMessageText(prompt)}
                    className="px-3 py-1.5 rounded-xl glass-button text-xs font-bold text-[#202020] hover:bg-[#FFD83D]/55"
                  >
                    {prompt}
                  </motion.button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isMine = msg.sender_id === currentUserId;
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: CLASSIC_EASE }}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isMine
                        ? 'glass-button-ink rounded-br-md'
                        : 'glass-card text-[#202020] rounded-bl-md'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                  </div>
                  <div className="mt-1 px-1 flex items-center gap-1.5 text-[11px] text-[#555555]">
                    <span>{isMine ? 'You' : msg.sender_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Compose Box */}
      <div className="bg-white/60 backdrop-blur-md border-t border-white/85 p-3">
        {error && (
          <p role="alert" className="text-xs text-rose-700 mb-2 px-1">
            {error}
          </p>
        )}

        {canSend ? (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor={inputId} className="sr-only">
              Message to {partnerName}
            </label>
            <input
              id={inputId}
              type="text"
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              maxLength={1000}
              placeholder={`Write a message to ${partnerName}...`}
              className="flex-1 h-10 px-3.5 rounded-xl glass-input text-sm text-[#202020] placeholder:text-[#555555]/75 focus:outline-none"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.95 }}
              disabled={sending || !draft.trim()}
              aria-label="Send message"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl glass-button glass-tint-yellow text-[#202020] text-xs font-bold hover:bg-[#78DCA0]/65 disabled:opacity-50 shrink-0 liquid-sheen"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </motion.button>
          </form>
        ) : (
          <div className="rounded-xl glass-card px-3.5 py-2.5 text-xs font-medium text-[#555555] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#202020] shrink-0" />
            <span>Deal completed — chat history archived for your records.</span>
          </div>
        )}
      </div>
    </div>
  );
}
