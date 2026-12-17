import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getDb } from '../config/database.ts';
import { ENV } from '../config/env.ts';
import { isSupabaseConfigured, uploadToSupabaseStorage } from '../config/supabase.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import {
  findSmartBarterMatches,
  validateListingInput,
} from '../../src/utils/marketplaceLogic.ts';
import type { Listing, ListingStatus } from '../../src/types/index.ts';

interface JoinedListingRow {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  original_price: number | null;
  condition: string;
  listing_type: string;
  exchange_preferences: string;
  image_urls: string;
  status: string;
  is_demo: number;
  created_at: string;
  seller_full_name: string;
  seller_college_name: string;
  seller_department: string;
  seller_study_year: string;
  is_favourited?: number;
}

function parseImageUrls(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((u) => typeof u === 'string') : [];
  } catch {
    return [];
  }
}

export function mapJoinedListing(row: JoinedListingRow): Listing {
  return {
    id: row.id,
    seller_id: row.seller_id,
    title: row.title,
    description: row.description,
    category: row.category as Listing['category'],
    price: Number(row.price),
    original_price: row.original_price !== null ? Number(row.original_price) : null,
    condition: row.condition as Listing['condition'],
    listing_type: row.listing_type as Listing['listing_type'],
    exchange_preferences: row.exchange_preferences || '',
    image_urls: parseImageUrls(row.image_urls),
    status: row.status as ListingStatus,
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
    is_favourited: Boolean(row.is_favourited),
    seller: {
      id: row.seller_id,
      full_name: row.seller_full_name,
      college_name: row.seller_college_name,
      department: row.seller_department,
      study_year: row.seller_study_year as Listing['seller'] extends undefined
        ? never
        : NonNullable<Listing['seller']>['study_year'],
    },
  };
}

export function listListings(req: AuthenticatedRequest, res: Response): void {
  const {
    search = '',
    category = '',
    condition = '',
    listingType = '',
    minPrice = '',
    maxPrice = '',
    sort = 'newest',
    sellerId = '',
    status = 'active',
  } = req.query;

  const db = getDb();
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (status && status !== 'all') {
    conditions.push('l.status = ?');
    params.push(String(status));
  } else {
    conditions.push("l.status <> 'removed'");
  }

  if (sellerId) {
    conditions.push('l.seller_id = ?');
    params.push(String(sellerId));
  }

  if (search) {
    const term = `%${String(search).trim().toLowerCase()}%`;
    conditions.push('(LOWER(l.title) LIKE ? OR LOWER(l.description) LIKE ? OR LOWER(l.category) LIKE ?)');
    params.push(term, term, term);
  }

  if (category && category !== 'All') {
    conditions.push('l.category = ?');
    params.push(String(category));
  }

  if (condition && condition !== 'All') {
    conditions.push('l.condition = ?');
    params.push(String(condition));
  }

  if (listingType && listingType !== 'All') {
    conditions.push('l.listing_type = ?');
    params.push(String(listingType));
  }

  if (minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    conditions.push('l.price >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    conditions.push('l.price <= ?');
    params.push(Number(maxPrice));
  }

  const orderBy =
    sort === 'price_asc'
      ? 'l.price ASC, l.created_at DESC'
      : sort === 'price_desc'
        ? 'l.price DESC, l.created_at DESC'
        : 'l.created_at DESC';

  const userId = req.user?.id || '';
  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      l.*,
      p.full_name AS seller_full_name,
      p.college_name AS seller_college_name,
      p.department AS seller_department,
      p.study_year AS seller_study_year,
      CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END AS is_favourited
    FROM listings l
    JOIN profiles p ON p.id = l.seller_id
    LEFT JOIN favourites f ON f.listing_id = l.id AND f.user_id = ?
    ${whereClause}
    ORDER BY ${orderBy}
  `;

  const rows = db.prepare(sql).all(userId, ...params) as unknown as JoinedListingRow[];
  res.json({ listings: rows.map(mapJoinedListing) });
}

export function getListingById(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const db = getDb();
  const userId = req.user?.id || '';

  const row = db
    .prepare(
      `SELECT
        l.*,
        p.full_name AS seller_full_name,
        p.college_name AS seller_college_name,
        p.department AS seller_department,
        p.study_year AS seller_study_year,
        CASE WHEN f.id IS NOT NULL THEN 1 ELSE 0 END AS is_favourited
      FROM listings l
      JOIN profiles p ON p.id = l.seller_id
      LEFT JOIN favourites f ON f.listing_id = l.id AND f.user_id = ?
      WHERE l.id = ?`,
    )
    .get(userId, id) as unknown as JoinedListingRow | undefined;

  if (!row || (row.status === 'removed' && req.user?.role !== 'admin' && req.user?.id !== row.seller_id)) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  const listing = mapJoinedListing(row);

  // Compute Smart Barter Matches from active listings
  const activeRows = db
    .prepare(
      `SELECT l.*, p.full_name AS seller_full_name, p.college_name AS seller_college_name,
              p.department AS seller_department, p.study_year AS seller_study_year
       FROM listings l
       JOIN profiles p ON p.id = l.seller_id
       WHERE l.status = 'active' AND l.id <> ?`,
    )
    .all(id) as unknown as JoinedListingRow[];

  const barterMatches = findSmartBarterMatches(
    listing,
    activeRows.map(mapJoinedListing),
    3,
  );

  res.json({ listing, barterMatches });
}

export function createListing(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const {
    title,
    description,
    category,
    price,
    original_price,
    condition,
    listing_type,
    exchange_preferences,
    image_urls,
  } = req.body ?? {};

  const normalizedPrice = listing_type === 'Donate' ? 0 : Number(price ?? 0);
  const validation = validateListingInput({
    title,
    description,
    category,
    price: normalizedPrice,
    condition,
    listing_type,
  });

  if (!validation.valid) {
    res.status(400).json({ error: Object.values(validation.errors)[0], errors: validation.errors });
    return;
  }

  const cleanImages = Array.isArray(image_urls)
    ? image_urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).slice(0, 5)
    : [];

  const parsedOriginal =
    original_price !== undefined && original_price !== null && original_price !== ''
      ? Math.max(0, Number(original_price))
      : null;

  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString().replace('T', ' ').slice(0, 19);

  db.prepare(`
    INSERT INTO listings (
      id, seller_id, title, description, category, price, original_price,
      condition, listing_type, exchange_preferences, image_urls, status, is_demo, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', 0, ?)
  `).run(
    id,
    req.user.id,
    String(title).trim(),
    String(description).trim(),
    String(category),
    normalizedPrice,
    parsedOriginal,
    String(condition),
    String(listing_type),
    String(exchange_preferences || '').trim(),
    JSON.stringify(cleanImages),
    createdAt,
  );

  const created = db
    .prepare(
      `SELECT l.*, p.full_name AS seller_full_name, p.college_name AS seller_college_name,
              p.department AS seller_department, p.study_year AS seller_study_year
       FROM listings l JOIN profiles p ON p.id = l.seller_id WHERE l.id = ?`,
    )
    .get(id) as unknown as JoinedListingRow;

  res.status(201).json({ listing: mapJoinedListing(created) });
}

export function updateListing(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM listings WHERE id = ?').get(id) as
    | { seller_id: string; status: string }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  if (existing.seller_id !== req.user.id && req.user.role !== 'admin') {
    res.status(403).json({ error: 'You can only edit your own listings.' });
    return;
  }

  const {
    title,
    description,
    category,
    price,
    original_price,
    condition,
    listing_type,
    exchange_preferences,
    image_urls,
    status,
  } = req.body ?? {};

  const normalizedPrice = listing_type === 'Donate' ? 0 : Number(price ?? 0);
  const validation = validateListingInput({
    title,
    description,
    category,
    price: normalizedPrice,
    condition,
    listing_type,
  });

  if (!validation.valid) {
    res.status(400).json({ error: Object.values(validation.errors)[0], errors: validation.errors });
    return;
  }

  const allowedStatuses = ['active', 'sold', 'exchanged', 'rented'];
  const nextStatus = allowedStatuses.includes(String(status)) ? String(status) : existing.status;

  const cleanImages = Array.isArray(image_urls)
    ? image_urls.filter((u): u is string => typeof u === 'string' && u.trim().length > 0).slice(0, 5)
    : [];

  const parsedOriginal =
    original_price !== undefined && original_price !== null && original_price !== ''
      ? Math.max(0, Number(original_price))
      : null;

  db.prepare(`
    UPDATE listings
    SET title = ?, description = ?, category = ?, price = ?, original_price = ?,
        condition = ?, listing_type = ?, exchange_preferences = ?, image_urls = ?, status = ?
    WHERE id = ?
  `).run(
    String(title).trim(),
    String(description).trim(),
    String(category),
    normalizedPrice,
    parsedOriginal,
    String(condition),
    String(listing_type),
    String(exchange_preferences || '').trim(),
    JSON.stringify(cleanImages),
    nextStatus,
    id,
  );

  const updated = db
    .prepare(
      `SELECT l.*, p.full_name AS seller_full_name, p.college_name AS seller_college_name,
              p.department AS seller_department, p.study_year AS seller_study_year
       FROM listings l JOIN profiles p ON p.id = l.seller_id WHERE l.id = ?`,
    )
    .get(id) as unknown as JoinedListingRow;

  res.json({ listing: mapJoinedListing(updated) });
}

export function deleteListing(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { id } = req.params;
  const db = getDb();
  const existing = db.prepare('SELECT seller_id FROM listings WHERE id = ?').get(id) as
    | { seller_id: string }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  if (existing.seller_id !== req.user.id && req.user.role !== 'admin') {
    res.status(403).json({ error: 'You can only delete your own listings.' });
    return;
  }

  db.prepare('DELETE FROM listings WHERE id = ?').run(id);
  res.json({ message: 'Listing deleted successfully.' });
}

export async function uploadListingImages(req: AuthenticatedRequest, res: Response): Promise<void> {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const files = (req as Request & { files?: Express.Multer.File[] }).files;
  if (!files || files.length === 0) {
    res.status(400).json({ error: 'No image files received.' });
    return;
  }

  fs.mkdirSync(ENV.UPLOADS_DIR, { recursive: true });
  const urls: string[] = [];

  for (const file of files) {
    if (isSupabaseConfigured() && file.buffer) {
      const remoteUrl = await uploadToSupabaseStorage(
        file.originalname,
        file.buffer,
        file.mimetype,
        req.user.id,
      );
      if (remoteUrl) {
        urls.push(remoteUrl);
        continue;
      }
    }
    if (file.filename) {
      urls.push(`/uploads/${file.filename}`);
    } else if (file.buffer) {
      const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
      const fallbackName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}${ext}`;
      fs.writeFileSync(path.join(ENV.UPLOADS_DIR, fallbackName), file.buffer);
      urls.push(`/uploads/${fallbackName}`);
    }
  }

  res.status(201).json({ urls });
}
