import fs from 'node:fs';
import path from 'node:path';
import type { NextFunction, Request, Response } from 'express';
import { getDb } from '../config/database.ts';
import { verifyAuthToken } from '../services/authService.ts';
import type { UserProfile } from '../../src/types/index.ts';

export interface AuthenticatedRequest extends Request {
  user?: UserProfile;
}

interface DbProfileRow {
  id: string;
  full_name: string;
  email: string;
  college_name: string;
  department: string;
  study_year: string;
  role: 'student' | 'admin';
  is_suspended: number;
  created_at: string;
}

function mapProfile(row: DbProfileRow): UserProfile {
  return {
    id: row.id,
    full_name: row.full_name,
    email: row.email,
    college_name: row.college_name,
    department: row.department,
    study_year: row.study_year as UserProfile['study_year'],
    role: row.role,
    is_suspended: Boolean(row.is_suspended),
    created_at: row.created_at,
  };
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.campusloop_token;
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

/**
 * Populates req.user if a valid token exists, without blocking anonymous requests.
 */
export function optionalAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    next();
    return;
  }

  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, full_name, email, college_name, department, study_year, role, is_suspended, created_at FROM profiles WHERE id = ?',
    )
    .get(payload.sub) as DbProfileRow | undefined;

  if (row && !row.is_suspended) {
    req.user = mapProfile(row);
  }
  next();
}

/**
 * Requires an authenticated, non-suspended user verified against the database.
 */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, full_name, email, college_name, department, study_year, role, is_suspended, created_at FROM profiles WHERE id = ?',
    )
    .get(payload.sub) as DbProfileRow | undefined;

  if (!row) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  if (row.is_suspended) {
    res.status(403).json({ error: 'Your account has been suspended by campus moderation.' });
    return;
  }

  req.user = mapProfile(row);
  next();
}

/**
 * Restricts route access strictly to authenticated administrators.
 */
export function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  next();
}

let cachedFirebaseApiKey: string | null = null;
function getFirebaseApiKey(): string | null {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { apiKey?: string };
      cachedFirebaseApiKey = raw.apiKey || '';
      return cachedFirebaseApiKey;
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Verifies a Firebase Auth ID token for the /api/upload image storage route.
 */
export async function requireFirebaseUploadAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Please sign in with Google before uploading product photos.' });
    return;
  }

  const apiKey = getFirebaseApiKey();
  if (apiKey) {
    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken: token }),
        },
      );
      if (resp.ok) {
        const json = (await resp.json()) as {
          users?: Array<{ localId?: string; email?: string; displayName?: string; disabled?: boolean }>;
        };
        const fbUser = json.users?.[0];
        if (fbUser?.localId && !fbUser.disabled) {
          req.user = {
            id: fbUser.localId,
            full_name: fbUser.displayName || 'Student',
            email: fbUser.email || '',
            college_name: '',
            department: '',
            study_year: '1st Year',
            role: 'student',
            is_suspended: false,
            created_at: new Date().toISOString(),
          };
          next();
          return;
        }
      }
    } catch {
      // fall through to local JWT fallback
    }
  }

  requireAuth(req, res, next);
}

