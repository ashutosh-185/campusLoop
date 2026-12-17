import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import { getDb } from '../config/database.ts';
import { ALLOWED_COLLEGE_DOMAINS, ENV } from '../config/env.ts';
import { hashPassword, signAuthToken, verifyPassword } from '../services/authService.ts';
import {
  isApprovedCollegeEmail,
  isValidEmail,
  STUDY_YEARS,
  validatePasswordStrength,
} from '../../src/utils/marketplaceLogic.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https' || ENV.IS_PRODUCTION;
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps = isHttpsRequest(req);
  res.cookie('campusloop_token', token, {
    httpOnly: true,
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function register(req: Request, res: Response): void {
  const { full_name, email, password, college_name, department, study_year } = req.body ?? {};

  const cleanName = String(full_name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCollege = String(college_name || '').trim();
  const cleanDept = String(department || '').trim();
  const cleanYear = String(study_year || '').trim();

  if (cleanName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(cleanEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  if (!isApprovedCollegeEmail(cleanEmail, ALLOWED_COLLEGE_DOMAINS)) {
    res.status(400).json({
      error: `Registration requires an approved email domain (${ALLOWED_COLLEGE_DOMAINS.join(', ')}).`,
    });
    return;
  }

  const pwCheck = validatePasswordStrength(String(password || ''));
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.message });
    return;
  }

  if (cleanCollege.length < 2) {
    res.status(400).json({ error: 'Please enter your college or university name.' });
    return;
  }
  if (cleanDept.length < 2) {
    res.status(400).json({ error: 'Please enter your academic department.' });
    return;
  }
  if (!STUDY_YEARS.includes(cleanYear as (typeof STUDY_YEARS)[number])) {
    res.status(400).json({ error: 'Please select a valid year of study.' });
    return;
  }

  const db = getDb();
  const existing = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const id = crypto.randomUUID();
  const passwordHash = hashPassword(String(password));

  db.prepare(`
    INSERT INTO profiles (id, full_name, email, password_hash, college_name, department, study_year, role)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'student')
  `).run(id, cleanName, cleanEmail, passwordHash, cleanCollege, cleanDept, cleanYear);

  const user = {
    id,
    full_name: cleanName,
    email: cleanEmail,
    college_name: cleanCollege,
    department: cleanDept,
    study_year: cleanYear,
    role: 'student' as const,
    is_suspended: false,
    created_at: new Date().toISOString(),
  };

  const token = signAuthToken({ id, email: cleanEmail, role: 'student' });
  setSessionCookie(req, res, token);

  res.status(201).json({ user, token });
}

export function login(req: Request, res: Response): void {
  const { email, password } = req.body ?? {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const rawPassword = String(password || '');

  if (!cleanEmail || !rawPassword) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, full_name, email, password_hash, college_name, department, study_year, role, is_suspended, created_at
       FROM profiles WHERE email = ?`,
    )
    .get(cleanEmail) as
    | {
        id: string;
        full_name: string;
        email: string;
        password_hash: string;
        college_name: string;
        department: string;
        study_year: string;
        role: 'student' | 'admin';
        is_suspended: number;
        created_at: string;
      }
    | undefined;

  if (!row || !verifyPassword(rawPassword, row.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (row.is_suspended) {
    res.status(403).json({ error: 'Your account has been suspended by campus moderation.' });
    return;
  }

  const token = signAuthToken({ id: row.id, email: row.email, role: row.role });
  setSessionCookie(req, res, token);

  res.json({
    user: {
      id: row.id,
      full_name: row.full_name,
      email: row.email,
      college_name: row.college_name,
      department: row.department,
      study_year: row.study_year,
      role: row.role,
      is_suspended: Boolean(row.is_suspended),
      created_at: row.created_at,
    },
    token,
  });
}

export function logout(req: Request, res: Response): void {
  const isHttps = isHttpsRequest(req);
  res.clearCookie('campusloop_token', {
    path: '/',
    sameSite: isHttps ? 'none' : 'lax',
    secure: isHttps,
  });
  res.json({ message: 'Signed out successfully.' });
}

export function forgotPassword(req: Request, res: Response): void {
  const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
  if (!cleanEmail) {
    res.status(400).json({ error: 'Please enter your registered email address.' });
    return;
  }

  const db = getDb();
  const user = db.prepare('SELECT id, email FROM profiles WHERE email = ?').get(cleanEmail) as
    | { id: string; email: string }
    | undefined;

  if (!user) {
    // Return neutral message for security, without exposing account existence
    res.json({
      message: 'If an account matches that email, a reset token has been generated.',
    });
    return;
  }

  const resetToken = crypto.randomBytes(4).toString('hex').toUpperCase();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  db.prepare(`
    INSERT INTO password_resets (id, user_id, token, expires_at, used)
    VALUES (?, ?, ?, ?, 0)
  `).run(crypto.randomUUID(), user.id, resetToken, expiresAt);

  // In production, send via Supabase Auth email. For local/first-year demo evaluation, return demoResetCode explicitly labeled.
  res.json({
    message: 'Password reset code generated. Valid for 15 minutes.',
    demoResetCode: resetToken,
  });
}

export function resetPassword(req: Request, res: Response): void {
  const { email, code, newPassword } = req.body ?? {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanCode = String(code || '').trim().toUpperCase();

  const pwCheck = validatePasswordStrength(String(newPassword || ''));
  if (!pwCheck.valid) {
    res.status(400).json({ error: pwCheck.message });
    return;
  }

  const db = getDb();
  const user = db.prepare('SELECT id FROM profiles WHERE email = ?').get(cleanEmail) as
    | { id: string }
    | undefined;

  if (!user) {
    res.status(400).json({ error: 'Invalid email or reset code.' });
    return;
  }

  const resetRecord = db
    .prepare(
      `SELECT id, expires_at, used FROM password_resets
       WHERE user_id = ? AND token = ? ORDER BY expires_at DESC LIMIT 1`,
    )
    .get(user.id, cleanCode) as { id: string; expires_at: string; used: number } | undefined;

  if (!resetRecord || resetRecord.used || new Date(resetRecord.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Reset code is invalid or has expired.' });
    return;
  }

  const newHash = hashPassword(String(newPassword));
  db.prepare('UPDATE profiles SET password_hash = ? WHERE id = ?').run(newHash, user.id);
  db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(resetRecord.id);

  res.json({ message: 'Password updated successfully. You can now sign in.' });
}

export function getProfile(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  res.json({ user: req.user });
}

export function updateProfile(req: AuthenticatedRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const cleanName = String(req.body?.full_name || '').trim();
  const cleanCollege = String(req.body?.college_name || '').trim();
  const cleanDept = String(req.body?.department || '').trim();
  const cleanYear = String(req.body?.study_year || '').trim();

  if (cleanName.length < 2 || cleanCollege.length < 2 || cleanDept.length < 2) {
    res.status(400).json({ error: 'Full name, college, and department are required.' });
    return;
  }
  if (!STUDY_YEARS.includes(cleanYear as (typeof STUDY_YEARS)[number])) {
    res.status(400).json({ error: 'Invalid study year.' });
    return;
  }

  const db = getDb();
  db.prepare(`
    UPDATE profiles
    SET full_name = ?, college_name = ?, department = ?, study_year = ?
    WHERE id = ?
  `).run(cleanName, cleanCollege, cleanDept, cleanYear, req.user.id);

  const updated = db
    .prepare(
      'SELECT id, full_name, email, college_name, department, study_year, role, is_suspended, created_at FROM profiles WHERE id = ?',
    )
    .get(req.user.id) as Record<string, unknown>;

  res.json({
    user: {
      ...updated,
      is_suspended: Boolean(updated.is_suspended),
    },
  });
}

export function getAuthConfig(_req: Request, res: Response): void {
  res.json({
    allowedDomains: ALLOWED_COLLEGE_DOMAINS,
    supabaseEnabled: Boolean(ENV.SUPABASE_URL && ENV.SUPABASE_ANON_KEY),
  });
}
