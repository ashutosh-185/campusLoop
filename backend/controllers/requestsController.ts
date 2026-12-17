import crypto from 'node:crypto';
import type { Response } from 'express';
import { getDb } from '../config/database.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import type {
  ChatMessage,
  ListingRequest,
  RequestStatus,
  RequestType,
} from '../../src/types/index.ts';
import {
  canAccessRequestChat,
  canSendRequestChatMessage,
  validateChatMessage,
} from '../../src/utils/marketplaceLogic.ts';
import {
  broadcastMessageCreated,
  broadcastRequestUpdated,
  fetchMessagesForRequest,
} from '../services/chatWsService.ts';

interface JoinedRequestRow {
  id: string;
  listing_id: string;
  sender_id: string;
  receiver_id: string;
  request_type: string;
  offered_listing_id: string | null;
  message: string;
  status: string;
  created_at: string;
  listing_title: string;
  listing_price: number;
  listing_image_urls: string;
  listing_type: string;
  offered_listing_title: string | null;
  offered_listing_image_urls: string | null;
  sender_name: string;
  sender_department: string;
  sender_study_year: string;
  receiver_name: string;
  receiver_department: string;
  message_count?: number;
  last_message?: string | null;
  last_message_at?: string | null;
}

function firstImage(raw: string | null): string {
  if (!raw) return '';
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) && typeof arr[0] === 'string' ? arr[0] : '';
  } catch {
    return '';
  }
}

function mapRequest(row: JoinedRequestRow): ListingRequest {
  return {
    id: row.id,
    listing_id: row.listing_id,
    sender_id: row.sender_id,
    receiver_id: row.receiver_id,
    request_type: row.request_type as RequestType,
    offered_listing_id: row.offered_listing_id,
    message: row.message,
    status: row.status as RequestStatus,
    created_at: row.created_at,
    listing_title: row.listing_title,
    listing_price: Number(row.listing_price),
    listing_image: firstImage(row.listing_image_urls),
    listing_type: row.listing_type as ListingRequest['listing_type'],
    offered_listing_title: row.offered_listing_title,
    offered_listing_image: firstImage(row.offered_listing_image_urls),
    sender_name: row.sender_name,
    sender_department: row.sender_department,
    sender_study_year: row.sender_study_year,
    receiver_name: row.receiver_name,
    receiver_department: row.receiver_department,
    message_count: Number(row.message_count ?? 0),
    last_message: row.last_message ?? null,
    last_message_at: row.last_message_at ?? null,
  };
}

export function getRequests(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { type } = req.query;
  const db = getDb();

  let typeFilter = '';
  const params: Array<string> = [req.user.id, req.user.id];

  if (type && ['purchase', 'exchange', 'rental'].includes(String(type))) {
    typeFilter = 'AND r.request_type = ?';
    params.push(String(type));
  }

  const rows = db
    .prepare(
      `SELECT
        r.*,
        l.title AS listing_title,
        l.price AS listing_price,
        l.image_urls AS listing_image_urls,
        l.listing_type AS listing_type,
        ol.title AS offered_listing_title,
        ol.image_urls AS offered_listing_image_urls,
        sp.full_name AS sender_name,
        sp.department AS sender_department,
        sp.study_year AS sender_study_year,
        rp.full_name AS receiver_name,
        rp.department AS receiver_department,
        (SELECT COUNT(*) FROM messages m WHERE m.request_id = r.id) AS message_count,
        (SELECT m.body FROM messages m WHERE m.request_id = r.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message,
        (SELECT m.created_at FROM messages m WHERE m.request_id = r.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message_at
      FROM requests r
      JOIN listings l ON l.id = r.listing_id
      LEFT JOIN listings ol ON ol.id = r.offered_listing_id
      JOIN profiles sp ON sp.id = r.sender_id
      JOIN profiles rp ON rp.id = r.receiver_id
      WHERE (r.sender_id = ? OR r.receiver_id = ?) ${typeFilter}
      ORDER BY COALESCE(last_message_at, r.created_at) DESC`,
    )
    .all(...params) as unknown as JoinedRequestRow[];

  res.json({ requests: rows.map(mapRequest) });
}

export function createRequest(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { listing_id, request_type, offered_listing_id, message } = req.body ?? {};
  const cleanListingId = String(listing_id || '').trim();
  const cleanType = String(request_type || '').trim() as RequestType;
  const cleanMessage = String(message || '').trim();

  if (!cleanListingId) {
    res.status(400).json({ error: 'listing_id is required.' });
    return;
  }
  if (!['purchase', 'exchange', 'rental'].includes(cleanType)) {
    res.status(400).json({ error: 'Invalid request_type. Must be purchase, exchange, or rental.' });
    return;
  }

  const db = getDb();
  const listing = db
    .prepare('SELECT id, seller_id, status FROM listings WHERE id = ?')
    .get(cleanListingId) as { id: string; seller_id: string; status: string } | undefined;

  if (!listing || listing.status !== 'active') {
    res.status(404).json({ error: 'This listing is no longer available.' });
    return;
  }

  if (listing.seller_id === req.user.id) {
    res.status(400).json({ error: 'You cannot send a request on your own listing.' });
    return;
  }

  let validOfferedId: string | null = null;
  if (cleanType === 'exchange') {
    if (!offered_listing_id) {
      res.status(400).json({ error: 'Please choose one of your active listings to offer for exchange.' });
      return;
    }
    const offered = db
      .prepare('SELECT id, seller_id, status FROM listings WHERE id = ?')
      .get(String(offered_listing_id)) as
      | { id: string; seller_id: string; status: string }
      | undefined;

    if (!offered || offered.seller_id !== req.user.id || offered.status !== 'active') {
      res.status(400).json({ error: 'Selected exchange item must be one of your active listings.' });
      return;
    }
    validOfferedId = offered.id;
  }

  const duplicatePending = db
    .prepare(
      `SELECT id FROM requests
       WHERE listing_id = ? AND sender_id = ? AND request_type = ? AND status = 'pending'`,
    )
    .get(cleanListingId, req.user.id, cleanType);

  if (duplicatePending) {
    res.status(409).json({ error: 'You already have a pending request for this item.' });
    return;
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO requests (id, listing_id, sender_id, receiver_id, request_type, offered_listing_id, message, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(id, cleanListingId, req.user.id, listing.seller_id, cleanType, validOfferedId, cleanMessage);

  const created = db
    .prepare(
      `SELECT
        r.*,
        l.title AS listing_title,
        l.price AS listing_price,
        l.image_urls AS listing_image_urls,
        l.listing_type AS listing_type,
        ol.title AS offered_listing_title,
        ol.image_urls AS offered_listing_image_urls,
        sp.full_name AS sender_name,
        sp.department AS sender_department,
        sp.study_year AS sender_study_year,
        rp.full_name AS receiver_name,
        rp.department AS receiver_department
      FROM requests r
      JOIN listings l ON l.id = r.listing_id
      LEFT JOIN listings ol ON ol.id = r.offered_listing_id
      JOIN profiles sp ON sp.id = r.sender_id
      JOIN profiles rp ON rp.id = r.receiver_id
      WHERE r.id = ?`,
    )
    .get(id) as unknown as JoinedRequestRow;

  res.status(201).json({ request: mapRequest(created) });
}

export function updateRequestStatus(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const nextStatus = String(req.body?.status || '').trim() as RequestStatus;
  if (!['accepted', 'rejected', 'completed'].includes(nextStatus)) {
    res.status(400).json({ error: 'Invalid status. Must be accepted, rejected, or completed.' });
    return;
  }

  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM requests WHERE id = ?')
    .get(id) as
    | {
        id: string;
        listing_id: string;
        sender_id: string;
        receiver_id: string;
        request_type: RequestType;
        offered_listing_id: string | null;
        status: RequestStatus;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Request not found.' });
    return;
  }

  const isReceiver = existing.receiver_id === req.user.id;
  const isSender = existing.sender_id === req.user.id;

  if (!isReceiver && !isSender) {
    res.status(403).json({ error: 'You are not a participant in this request.' });
    return;
  }

  // Only the receiver (item owner) can accept or reject a pending request
  if ((nextStatus === 'accepted' || nextStatus === 'rejected') && !isReceiver) {
    res.status(403).json({ error: 'Only the listing owner can accept or reject this request.' });
    return;
  }

  db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(nextStatus, id);

  // Sync listing status when request is completed
  if (nextStatus === 'completed') {
    const targetListingStatus =
      existing.request_type === 'exchange'
        ? 'exchanged'
        : existing.request_type === 'rental'
          ? 'rented'
          : 'sold';

    db.prepare('UPDATE listings SET status = ? WHERE id = ?').run(
      targetListingStatus,
      existing.listing_id,
    );

    if (existing.request_type === 'exchange' && existing.offered_listing_id) {
      db.prepare("UPDATE listings SET status = 'exchanged' WHERE id = ?").run(
        existing.offered_listing_id,
      );
    }
  }

  const updated = db
    .prepare(
      `SELECT
        r.*,
        l.title AS listing_title,
        l.price AS listing_price,
        l.image_urls AS listing_image_urls,
        l.listing_type AS listing_type,
        ol.title AS offered_listing_title,
        ol.image_urls AS offered_listing_image_urls,
        sp.full_name AS sender_name,
        sp.department AS sender_department,
        sp.study_year AS sender_study_year,
        rp.full_name AS receiver_name,
        rp.department AS receiver_department,
        (SELECT COUNT(*) FROM messages m WHERE m.request_id = r.id) AS message_count,
        (SELECT m.body FROM messages m WHERE m.request_id = r.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message,
        (SELECT m.created_at FROM messages m WHERE m.request_id = r.id ORDER BY m.created_at DESC, m.rowid DESC LIMIT 1) AS last_message_at
      FROM requests r
      JOIN listings l ON l.id = r.listing_id
      LEFT JOIN listings ol ON ol.id = r.offered_listing_id
      JOIN profiles sp ON sp.id = r.sender_id
      JOIN profiles rp ON rp.id = r.receiver_id
      WHERE r.id = ?`,
    )
    .get(id) as unknown as JoinedRequestRow;

  const mapped = mapRequest(updated);
  broadcastRequestUpdated(mapped);
  res.json({ request: mapped });
}

export function getRequestMessages(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const requestId = String(req.params.id || '').trim();
  const db = getDb();
  const existing = db
    .prepare('SELECT id, sender_id, receiver_id, status FROM requests WHERE id = ?')
    .get(requestId) as
    | { id: string; sender_id: string; receiver_id: string; status: RequestStatus }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Request not found.' });
    return;
  }

  if (existing.sender_id !== req.user.id && existing.receiver_id !== req.user.id) {
    res.status(403).json({ error: 'You are not a participant in this request.' });
    return;
  }

  if (!canAccessRequestChat(existing.status)) {
    res.status(403).json({
      error: 'Chat is only available after the seller accepts the request.',
    });
    return;
  }

  const messages = fetchMessagesForRequest(requestId);
  res.json({ messages, requestStatus: existing.status });
}

export function sendRequestMessage(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const requestId = String(req.params.id || '').trim();
  const db = getDb();
  const existing = db
    .prepare('SELECT id, sender_id, receiver_id, status FROM requests WHERE id = ?')
    .get(requestId) as
    | { id: string; sender_id: string; receiver_id: string; status: RequestStatus }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Request not found.' });
    return;
  }

  if (existing.sender_id !== req.user.id && existing.receiver_id !== req.user.id) {
    res.status(403).json({ error: 'You are not a participant in this request.' });
    return;
  }

  if (!canSendRequestChatMessage(existing.status)) {
    res.status(403).json({
      error:
        existing.status === 'completed'
          ? 'This deal has been completed and its chat is archived.'
          : 'Chat unlocks once the seller accepts this request.',
    });
    return;
  }

  const validation = validateChatMessage(String(req.body?.body || ''));
  if (!validation.valid) {
    res.status(400).json({ error: validation.error || 'Invalid message.' });
    return;
  }

  const messageId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  db.prepare(
    'INSERT INTO messages (id, request_id, sender_id, body, created_at) VALUES (?, ?, ?, ?, ?)',
  ).run(messageId, requestId, req.user.id, validation.cleaned, createdAt);

  const message: ChatMessage = {
    id: messageId,
    request_id: requestId,
    sender_id: req.user.id,
    sender_name: req.user.full_name,
    body: validation.cleaned,
    created_at: createdAt,
  };

  broadcastMessageCreated(requestId, message, [existing.sender_id, existing.receiver_id]);
  res.status(201).json({ message });
}
