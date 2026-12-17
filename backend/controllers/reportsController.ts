import crypto from 'node:crypto';
import type { Response } from 'express';
import { getDb } from '../config/database.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

const VALID_REASONS = [
  'Inappropriate content',
  'Misleading price or condition',
  'Prohibited campus item',
  'Spam or duplicate',
  'Suspected scam',
];

export function createReport(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required to report a listing.' });
    return;
  }

  const { listing_id, reason, description } = req.body ?? {};
  const cleanListingId = String(listing_id || '').trim();
  const cleanReason = String(reason || '').trim();
  const cleanDescription = String(description || '').trim();

  if (!cleanListingId) {
    res.status(400).json({ error: 'listing_id is required.' });
    return;
  }
  if (!VALID_REASONS.includes(cleanReason)) {
    res.status(400).json({ error: 'Please select a valid report reason.' });
    return;
  }

  const db = getDb();
  const listing = db.prepare('SELECT id FROM listings WHERE id = ?').get(cleanListingId);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const id = crypto.randomUUID();
  db.prepare(`
    INSERT INTO reports (id, reporter_id, listing_id, reason, description, status)
    VALUES (?, ?, ?, ?, ?, 'open')
  `).run(id, req.user.id, cleanListingId, cleanReason, cleanDescription);

  res.status(201).json({
    message: 'Report submitted for campus admin review.',
    reportId: id,
  });
}
