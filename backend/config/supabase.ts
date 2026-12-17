import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ENV } from './env.ts';

let supabaseAdmin: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(ENV.SUPABASE_URL && ENV.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabaseAdmin(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!supabaseAdmin) {
    supabaseAdmin = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return supabaseAdmin;
}

/**
 * Uploads an image buffer to Supabase Storage bucket `listing-images`
 * when Supabase credentials are configured. Returns public URL or null.
 */
export async function uploadToSupabaseStorage(
  fileName: string,
  buffer: Buffer,
  mimeType: string,
  userId: string,
): Promise<string | null> {
  const client = getSupabaseAdmin();
  if (!client) return null;

  const objectPath = `${userId}/${Date.now()}-${fileName}`;
  const { error } = await client.storage
    .from('listing-images')
    .upload(objectPath, buffer, {
      contentType: mimeType,
      upsert: false,
    });

  if (error) {
    console.error('Supabase Storage upload error:', error.message);
    return null;
  }

  const { data } = client.storage.from('listing-images').getPublicUrl(objectPath);
  return data.publicUrl;
}
