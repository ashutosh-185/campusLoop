import type { Response } from 'express';
import { getDb } from '../config/database.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { mapJoinedListing } from './listingsController.ts';

export function getAdminStats(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();

  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM profiles').get() as { c: number }).c;
  const suspendedUsers = (
    db.prepare('SELECT COUNT(*) as c FROM profiles WHERE is_suspended = 1').get() as { c: number }
  ).c;
  const totalListings = (db.prepare('SELECT COUNT(*) as c FROM listings').get() as { c: number }).c;
  const activeListings = (
    db.prepare("SELECT COUNT(*) as c FROM listings WHERE status = 'active'").get() as { c: number }
  ).c;
  const completedTransactions = (
    db.prepare("SELECT COUNT(*) as c FROM requests WHERE status = 'completed'").get() as { c: number }
  ).c;
  const openReports = (
    db.prepare("SELECT COUNT(*) as c FROM reports WHERE status = 'open'").get() as { c: number }
  ).c;
  const totalRequests = (db.prepare('SELECT COUNT(*) as c FROM requests').get() as { c: number }).c;

  const categoryBreakdown = db
    .prepare(
      `SELECT category, COUNT(*) as count
       FROM listings
       WHERE status <> 'removed'
       GROUP BY category
       ORDER BY count DESC`,
    )
    .all() as Array<{ category: string; count: number }>;

  res.json({
    stats: {
      totalUsers,
      suspendedUsers,
      totalListings,
      activeListings,
      completedTransactions,
      openReports,
      totalRequests,
      categoryBreakdown,
    },
  });
}

export function getAdminUsers(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, full_name, email, college_name, department, study_year, role, is_suspended, created_at
       FROM profiles
       ORDER BY created_at DESC`,
    )
    .all() as Array<Record<string, unknown>>;

  res.json({
    users: rows.map((u) => ({
      ...u,
      is_suspended: Boolean(u.is_suspended),
    })),
  });
}

export function toggleUserSuspension(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const isSuspended = Boolean(req.body?.is_suspended);

  if (req.user?.id === id) {
    res.status(400).json({ error: 'Admins cannot suspend their own account.' });
    return;
  }

  const db = getDb();
  const target = db.prepare('SELECT id, role FROM profiles WHERE id = ?').get(id) as
    | { id: string; role: string }
    | undefined;

  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  db.prepare('UPDATE profiles SET is_suspended = ? WHERE id = ?').run(isSuspended ? 1 : 0, id);
  res.json({ message: isSuspended ? 'User account suspended.' : 'User account reinstated.', is_suspended: isSuspended });
}

export function getAdminListings(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT l.*, p.full_name AS seller_full_name, p.college_name AS seller_college_name,
              p.department AS seller_department, p.study_year AS seller_study_year
       FROM listings l
       JOIN profiles p ON p.id = l.seller_id
       ORDER BY l.created_at DESC`,
    )
    .all() as unknown as Parameters<typeof mapJoinedListing>[0][];

  res.json({ listings: rows.map(mapJoinedListing) });
}

export function moderateListing(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const status = String(req.body?.status || '').trim();
  if (!['active', 'removed'].includes(status)) {
    res.status(400).json({ error: 'Invalid status. Use active or removed.' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM listings WHERE id = ?').get(id);
  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }

  db.prepare('UPDATE listings SET status = ? WHERE id = ?').run(status, id);
  if (status === 'removed') {
    db.prepare("UPDATE reports SET status = 'resolved' WHERE listing_id = ? AND status = 'open'").run(id);
  }

  res.json({ message: status === 'removed' ? 'Listing removed by moderation.' : 'Listing restored.', status });
}

export function getAdminReports(_req: AuthenticatedRequest, res: Response): void {
  const db = getDb();
  const reports = db
    .prepare(
      `SELECT
        rep.*,
        l.title AS listing_title,
        l.status AS listing_status,
        rp.full_name AS reporter_name,
        sp.full_name AS seller_name
      FROM reports rep
      JOIN listings l ON l.id = rep.listing_id
      JOIN profiles rp ON rp.id = rep.reporter_id
      JOIN profiles sp ON sp.id = l.seller_id
      ORDER BY CASE WHEN rep.status = 'open' THEN 0 ELSE 1 END, rep.created_at DESC`,
    )
    .all();

  res.json({ reports });
}

export function resolveReport(req: AuthenticatedRequest, res: Response): void {
  const { id } = req.params;
  const status = String(req.body?.status || '').trim();
  const removeListing = Boolean(req.body?.remove_listing);

  if (!['resolved', 'dismissed'].includes(status)) {
    res.status(400).json({ error: 'Status must be resolved or dismissed.' });
    return;
  }

  const db = getDb();
  const report = db.prepare('SELECT id, listing_id FROM reports WHERE id = ?').get(id) as
    | { id: string; listing_id: string }
    | undefined;

  if (!report) {
    res.status(404).json({ error: 'Report not found.' });
    return;
  }

  db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, id);
  if (removeListing) {
    db.prepare("UPDATE listings SET status = 'removed' WHERE id = ?").run(report.listing_id);
  }

  res.json({ message: `Report marked as ${status}.` });
}
