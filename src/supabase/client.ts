import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config.js';

let supabaseClient: SupabaseClient | null = null;

/**
 * Supabase kliens létrehozása vagy visszaadása (singleton)
 * Service Role Key-t használ admin műveletekhez
 */
export function getSupabaseClient(): SupabaseClient {
  if (!supabaseClient) {
    if (!config.supabase.serviceRoleKey) {
      throw new Error('SUPABASE_SERVICE_ROLE_KEY nincs beállítva');
    }

    supabaseClient = createClient(
      config.supabase.url,
      config.supabase.serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );
  }

  return supabaseClient;
}

/**
 * Content típus definíció a Supabase-ből
 */
export interface ContentRow {
  id: string;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  description: string | null;
  content_type: string;
  status: string;
  language: string;
  featured_image_url: string | null;
  thumbnail_image_url: string | null;
  header_image_url: string | null;
  wide_image_url: string | null;
  original_image_url: string | null;
  date_published: string | null;
  event_start_datetime: string | null;
  event_end_datetime: string | null;
  event_location_details: string | null;
  ticket_price: string | null;
  ticket_url: string | null;
  organizer_contact: string | null;
  event_capacity: number | null;
  registration_required: boolean | null;
  performers: string[] | null;
  metadata: Record<string, unknown> | null;
  media_urls: string[] | null;
  homepage_featured: boolean | null;
  homepage_rank: number | null;
  include_in_external_api: boolean | null;
  author_id: string | null;
  parent_content_id: string | null;
  subtitle: string | null;
  additional_content: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  featured: boolean | null;
}

/**
 * Author típus definíció
 */
export interface AuthorRow {
  id: string;
  name: string;
  email: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Category típus definíció
 */
export interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  slug: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Location típus definíció
 */
export interface LocationRow {
  id: string;
  name: string;
  address: string | null;
  description: string | null;
  slug: string | null;
  latitude: number | null;
  longitude: number | null;
  contact_info: Record<string, unknown> | null;
  opening_hours: Record<string, unknown> | null;
  website_url: string | null;
  featured: boolean | null;
  created_at: string;
  updated_at: string;
}

/**
 * Homepage Schedule típus definíció
 */
export interface HomepageScheduleRow {
  id: string;
  content_id: string;
  position: number;
  start_time: string | null;
  end_time: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
