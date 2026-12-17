import path from 'node:path';
import dotenv from 'dotenv';
import { DEFAULT_ALLOWED_DOMAINS } from '../../src/utils/marketplaceLogic.ts';

dotenv.config();

const rawDomains = (process.env.ALLOWED_COLLEGE_DOMAINS || '').trim();
export const ALLOWED_COLLEGE_DOMAINS =
  rawDomains && rawDomains !== '*'
    ? rawDomains
        .split(',')
        .map((d) => d.trim().toLowerCase())
        .filter(Boolean)
    : DEFAULT_ALLOWED_DOMAINS;

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  JWT_SECRET:
    process.env.JWT_SECRET ||
    'campusloop-dev-secret-change-in-production-74475dd1',
  SUPABASE_URL: process.env.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || '',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
  DATA_DIR: path.resolve(process.cwd(), 'data'),
  UPLOADS_DIR: path.resolve(process.cwd(), 'uploads'),
  ASSETS_IMAGES_DIR: path.resolve(process.cwd(), 'src', 'assets', 'images'),
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
};
