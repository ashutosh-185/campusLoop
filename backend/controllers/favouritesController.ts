import crypto from 'node:crypto';
import type { Response } from 'express';
import { getDb } from '../config/database.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { mapJoinedListing } from './listingsController.ts';

export function getFavourites(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        l.*,
        p.full_name AS seller_full_name,
        p.college_name AS seller_college_name,
        p.department AS seller_department,
        p.study_year AS seller_study_year,
        1 AS is_favourited
      FROM favourites f
      JOIN listings l ON l.id = f.listing_id
      JOIN profiles p ON p.id = l.seller_id
      WHERE f.user_id = ? AND l.status <> 'removed'
      ORDER BY f.created_at DESC`,
    )
    .all(req.user.id) as unknown as Parameters<typeof mapJoinedListing>[0][];

  res.json({ favourites: rows.map(mapJoinedListing) });
}

export function addFavourite(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const listingId = String(req.body?.listing_id || '').trim();
  if (!listingId) {
    res.status(400).json({ error: 'listing_id is required.' });
    return;
  }

  const db = getDb();
  const listing = db.prepare("SELECT id FROM listings WHERE id = ? AND status <> 'removed'").get(listingId);
  if (!listing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  db.prepare(`
    INSERT OR IGNORE INTO favourites (id, user_id, listing_id)
    VALUES (?, ?, ?)
  `).run(crypto.randomUUID(), req.user.id, listingId);

  res.status(201).json({ message: 'Added to favourites.', listing_id: listingId });
}

export function removeFavourite(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const db = getDb();
  db.prepare('DELETE FROM favourites WHERE user_id = ? AND (listing_id = ? OR id = ?)').run(
    req.user.id,
    id,
    id,
  );

  res.json({ message: 'Removed from favourites.' });
}
