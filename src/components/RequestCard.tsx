import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRightLeft, Check, CheckCircle2, Lock, MessageSquare, X } from 'lucide-react';
import type { ChatMessage, ListingRequest, RequestStatus } from '../types/index';
import { canAccessRequestChat, formatCurrency } from '../utils/marketplaceLogic';
import { CLASSIC_EASE } from './MotionPrimitives';
import { SketchBorderBox } from './SketchPrimitives';
import { RequestChatPanel } from './RequestChatPanel';

interface RequestCardProps {
  request: ListingRequest;
  currentUserId: string;
  onUpdateStatus: (requestId: string, status: RequestStatus) => Promise<void>;
  updatingId?: string | null;
  defaultOpenChat?: boolean;
  onMessageAdded?: (requestId: string, message: ChatMessage) => void;
  onRequestUpdated?: (updated: ListingRequest) => void;
}

const STATUS_STYLE: Record<RequestStatus, { text: string; bgHex: string }> = {
  pending: { text: 'Pending', bgHex: '#FFD83D' },
  accepted: { text: 'Accepted', bgHex: '#78DCA0' },
  rejected: { text: 'Rejected', bgHex: '#FF719C' },
  completed: { text: 'Completed', bgHex: '#76BFFF' },
};

export function RequestCard({
  request,
  currentUserId,
  onUpdateStatus,
  updatingId,
  defaultOpenChat = false,
  onMessageAdded,
  onRequestUpdated,
}: RequestCardProps) {
  const [chatOpen, setChatOpen] = useState(defaultOpenChat);
  const isIncoming = request.receiver_id === currentUserId;
  const isUpdating = updatingId === request.id;
  const statusInfo = STATUS_STYLE[request.status];
  const chatUnlocked = canAccessRequestChat(request.status);

  return (
    <SketchBorderBox variant={1} className="rounded-2xl" hoverAccent={false}>
      <article className="glass-panel rounded-2xl p-5 space-y-4 liquid-iridescent-edge">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center flex-wrap gap-2 text-xs text-[#555555]">
              <span className="font-bold text-[#202020] capitalize">
                {request.request_type} Request
              </span>
              <span aria-hidden="true">·</span>
              <span>{isIncoming ? 'Incoming' : 'Sent by you'}</span>
              <span
                className="px-2 py-0.5 rounded-lg border border-white/85 text-[#202020] text-[11px] font-bold shadow-xs"
                style={{ backgroundColor: `${statusInfo.bgHex}bd` }}
              >
                {statusInfo.text}
              </span>
            </div>

            <h3 className="font-display text-base font-extrabold text-[#202020]">
              <Link to={`/marketplace/${request.listing_id}`} className="hover:underline decoration-[#FF719C] transition-colors">
                {request.listing_title || 'Campus Item'}
              </Link>
            </h3>

            <p className="text-xs text-[#555555]">
              {isIncoming
                ? `From ${request.sender_name} (${request.sender_department || 'Student'})`
                : `To ${request.receiver_name} (${request.receiver_department || 'Student'})`}
            </p>
          </div>

          <div className="text-left sm:text-right">
            <p className="font-mono text-sm font-bold text-[#202020] tabular-nums">
              {formatCurrency(request.listing_price || 0, request.listing_type)}
            </p>
            <p className="text-xs text-[#555555]">
              {new Date(request.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>

        {request.request_type === 'exchange' && request.offered_listing_title && (
          <div className="rounded-xl glass-tint-purple border border-white/85 px-4 py-3 flex items-center gap-3 text-sm">
            <ArrowRightLeft className="w-4 h-4 text-[#202020] shrink-0 stroke-[2.2]" />
            <div className="min-w-0">
              <span className="text-xs text-[#555555] block">Offered in exchange:</span>
              <Link
                to={`/marketplace/${request.offered_listing_id}`}
                className="font-bold text-[#202020] hover:underline decoration-[#A78BFA] truncate block transition-colors"
              >
                {request.offered_listing_title}
              </Link>
            </div>
          </div>
        )}

        {request.message && (
          <p className="text-sm text-[#202020] glass-card rounded-xl px-4 py-3 leading-relaxed">
            “{request.message}”
          </p>
        )}

        {request.status === 'pending' && (
          <div className="rounded-xl glass-tint-yellow border border-white/85 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#202020]">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isIncoming
                ? 'Accept this request to unlock direct buyer–seller chat.'
                : 'Chat unlocks once the seller accepts this request.'}
            </span>
          </div>
        )}

        {(isIncoming && request.status === 'pending') || chatUnlocked ? (
          <div className="pt-2 border-t border-[#202020]/10 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              {isIncoming && request.status === 'pending' && (
                <>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onUpdateStatus(request.id, 'accepted')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl glass-button glass-tint-green text-[#202020] text-xs font-bold hover:bg-[#78DCA0]/70 disabled:opacity-60"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept</span>
                  </button>
                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onUpdateStatus(request.id, 'rejected')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl glass-button glass-tint-pink text-[#202020] text-xs font-bold hover:bg-rose-500 hover:text-white disabled:opacity-60"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </>
              )}

              {chatUnlocked && (
                <button
                  type="button"
                  aria-expanded={chatOpen}
                  onClick={() => setChatOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-bold transition-colors ${
                    chatOpen
                      ? 'glass-button-ink'
                      : 'glass-button glass-tint-blue text-[#202020] hover:bg-[#FFD83D]/55'
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>
                    {chatOpen
                      ? 'Hide Chat'
                      : request.status === 'completed'
                        ? 'View Chat History'
                        : 'Open Chat'}
                  </span>
                  {(request.message_count ?? 0) > 0 && (
                    <span className="font-mono text-[11px] tabular-nums opacity-85">
                      ({request.message_count})
                    </span>
                  )}
                </button>
              )}

              {request.status === 'accepted' && (
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => onUpdateStatus(request.id, 'completed')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl glass-button text-[#202020] text-xs font-bold hover:bg-[#78DCA0]/55 disabled:opacity-60"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Completed</span>
                </button>
              )}
            </div>
          </div>
        ) : null}

        <AnimatePresence initial={false}>
          {chatUnlocked && chatOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: CLASSIC_EASE }}
            >
              <RequestChatPanel
                request={request}
                currentUserId={currentUserId}
                onMessageAdded={onMessageAdded}
                onRequestUpdated={onRequestUpdated}
                compact
              />
            </motion.div>
          )}
        </AnimatePresence>
      </article>
    </SketchBorderBox>
  );
}
