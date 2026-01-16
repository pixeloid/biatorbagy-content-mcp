import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';
import { generateSlug, ensureUniqueSlug } from '../utils/slug.js';

/**
 * update_article tool sémája
 */
export const updateArticleSchema = z.object({
  id: z.string().uuid().describe('Cikk azonosító (UUID) - kötelező'),

  // Módosítható mezők
  title: z.string().min(1).optional().describe('Új cím'),
  content: z.string().optional().describe('Új tartalom HTML formátumban'),
  excerpt: z.string().optional().describe('Új kivonat'),
  slug: z.string().optional().describe('Új URL slug'),
  author_id: z.string().uuid().nullable().optional().describe('Szerző azonosító (null a szerző eltávolításához)'),
  category_ids: z.array(z.string().uuid()).optional().describe('Kategória azonosítók tömbje (felülírja a meglévőket)'),
  location_ids: z.array(z.string().uuid()).optional().describe('Helyszín azonosítók tömbje (felülírja a meglévőket)'),
  featured_image_url: z.string().url().nullable().optional().describe('Kiemelt kép URL'),

  // Esemény mezők
  event_start_datetime: z.string().nullable().optional().describe('Esemény kezdete ISO formátumban'),
  event_end_datetime: z.string().nullable().optional().describe('Esemény vége ISO formátumban'),
  event_location_details: z.string().nullable().optional().describe('Helyszín részletek'),
  ticket_price: z.string().nullable().optional().describe('Jegyár'),
  ticket_url: z.string().url().nullable().optional().describe('Jegyvásárlás link'),
  organizer_contact: z.string().nullable().optional().describe('Szervező elérhetősége'),
  event_capacity: z.number().nullable().optional().describe('Maximum résztvevők száma'),
  registration_required: z.boolean().optional().describe('Regisztráció szükséges-e'),
  performers: z.array(z.string()).nullable().optional().describe('Fellépők listája'),

  // Egyéb
  include_in_external_api: z.boolean().optional().describe('External API-ban megjelenjen-e'),
});

export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;

/**
 * update_article tool végrehajtása
 */
export async function updateArticle(input: UpdateArticleInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Meglévő cikk lekérdezése
  const { data: existingArticle, error: fetchError } = await supabase
    .from('content')
    .select('*')
    .eq('id', input.id)
    .is('deleted_at', null)
    .in('content_type', ['news', 'event'])
    .single();

  if (fetchError || !existingArticle) {
    return JSON.stringify({
      success: false,
      error: 'Cikk nem található',
      hint: 'Ellenőrizd az id-t, vagy használd a list_articles toolt a meglévő cikkek listázásához',
    }, null, 2);
  }

  // Frissítendő mezők összeállítása
  const updateData: Record<string, any> = {};

  if (input.title !== undefined) {
    updateData.title = input.title;

    // Ha a cím változik és nem adtak meg új slug-ot, frissítsük azt is
    if (input.slug === undefined) {
      let newSlug = generateSlug(input.title);

      // Egyediség ellenőrzés (kivéve a saját slug-ot)
      const { data: existingSlugs } = await supabase
        .from('content')
        .select('slug')
        .neq('id', input.id)
        .is('deleted_at', null);

      const slugList = (existingSlugs || []).map(item => item.slug);
      updateData.slug = ensureUniqueSlug(newSlug, slugList);
    }
  }

  if (input.slug !== undefined) {
    // Egyediség ellenőrzés
    const { data: existingSlugs } = await supabase
      .from('content')
      .select('slug')
      .neq('id', input.id)
      .is('deleted_at', null);

    const slugList = (existingSlugs || []).map(item => item.slug);
    updateData.slug = ensureUniqueSlug(input.slug, slugList);
  }

  // Egyszerű mezők
  if (input.content !== undefined) updateData.content = input.content;
  if (input.excerpt !== undefined) {
    updateData.excerpt = input.excerpt;
    updateData.description = input.excerpt;
  }
  if (input.author_id !== undefined) updateData.author_id = input.author_id;
  if (input.featured_image_url !== undefined) updateData.featured_image_url = input.featured_image_url;
  if (input.include_in_external_api !== undefined) updateData.include_in_external_api = input.include_in_external_api;

  // Esemény mezők
  if (input.event_start_datetime !== undefined) updateData.event_start_datetime = input.event_start_datetime;
  if (input.event_end_datetime !== undefined) updateData.event_end_datetime = input.event_end_datetime;
  if (input.event_location_details !== undefined) updateData.event_location_details = input.event_location_details;
  if (input.ticket_price !== undefined) updateData.ticket_price = input.ticket_price;
  if (input.ticket_url !== undefined) updateData.ticket_url = input.ticket_url;
  if (input.organizer_contact !== undefined) updateData.organizer_contact = input.organizer_contact;
  if (input.event_capacity !== undefined) updateData.event_capacity = input.event_capacity;
  if (input.registration_required !== undefined) updateData.registration_required = input.registration_required;
  if (input.performers !== undefined) updateData.performers = input.performers;

  // updated_at frissítése
  updateData.updated_at = new Date().toISOString();

  // Cikk frissítése
  const { data: article, error: updateError } = await supabase
    .from('content')
    .update(updateData)
    .eq('id', input.id)
    .select()
    .single();

  if (updateError) {
    throw new Error(`Hiba a cikk frissítésekor: ${updateError.message}`);
  }

  // Kategóriák frissítése (ha megadták)
  if (input.category_ids !== undefined) {
    // Töröljük a meglévő kapcsolatokat
    await supabase
      .from('content_categories')
      .delete()
      .eq('content_id', input.id);

    // Új kapcsolatok létrehozása
    if (input.category_ids.length > 0) {
      const categoryLinks = input.category_ids.map(categoryId => ({
        content_id: input.id,
        category_id: categoryId,
      }));

      const { error: catError } = await supabase
        .from('content_categories')
        .insert(categoryLinks);

      if (catError) {
        console.error('Kategória frissítési hiba:', catError);
      }
    }
  }

  // Helyszínek frissítése (ha megadták)
  if (input.location_ids !== undefined) {
    // Töröljük a meglévő kapcsolatokat
    await supabase
      .from('content_locations')
      .delete()
      .eq('content_id', input.id);

    // Új kapcsolatok létrehozása
    if (input.location_ids.length > 0) {
      const locationLinks = input.location_ids.map(locationId => ({
        content_id: input.id,
        location_id: locationId,
      }));

      const { error: locError } = await supabase
        .from('content_locations')
        .insert(locationLinks);

      if (locError) {
        console.error('Helyszín frissítési hiba:', locError);
      }
    }
  }

  // Módosított mezők összegyűjtése
  const modifiedFields = Object.keys(updateData).filter(key => key !== 'updated_at');
  if (input.category_ids !== undefined) modifiedFields.push('categories');
  if (input.location_ids !== undefined) modifiedFields.push('locations');

  return JSON.stringify({
    success: true,
    message: 'Cikk sikeresen frissítve',
    article: {
      id: article.id,
      title: article.title,
      slug: article.slug,
      status: article.status,
      type: article.content_type === 'news' ? 'Hír' : 'Esemény',
    },
    modified_fields: modifiedFields,
  }, null, 2);
}

/**
 * Tool definíció az MCP-hez
 */
export const updateArticleTool = {
  name: 'update_article',
  description: `Meglévő cikk (hír vagy esemény) módosítása. Csak a megadott mezők frissülnek, a többi változatlan marad.

KÖTELEZŐ:
- id: A cikk azonosítója

Minden más mező opcionális - csak add meg azokat, amiket módosítani szeretnél.`,
  inputSchema: {
    type: 'object' as const,
    required: ['id'],
    properties: {
      id: {
        type: 'string',
        description: 'Cikk azonosító (UUID)',
      },
      title: {
        type: 'string',
        description: 'Új cím',
      },
      content: {
        type: 'string',
        description: 'Új tartalom HTML formátumban',
      },
      excerpt: {
        type: 'string',
        description: 'Új kivonat',
      },
      slug: {
        type: 'string',
        description: 'Új URL slug',
      },
      author_id: {
        type: ['string', 'null'],
        description: 'Szerző UUID (null az eltávolításhoz)',
      },
      category_ids: {
        type: 'array',
        items: { type: 'string' },
        description: 'Kategória UUID-k (felülírja a meglévőket)',
      },
      location_ids: {
        type: 'array',
        items: { type: 'string' },
        description: 'Helyszín UUID-k (felülírja a meglévőket)',
      },
      featured_image_url: {
        type: ['string', 'null'],
        description: 'Kiemelt kép URL',
      },
      event_start_datetime: {
        type: ['string', 'null'],
        description: 'Esemény kezdete ISO formátumban',
      },
      event_end_datetime: {
        type: ['string', 'null'],
        description: 'Esemény vége ISO formátumban',
      },
      event_location_details: {
        type: ['string', 'null'],
        description: 'Helyszín részletek',
      },
      ticket_price: {
        type: ['string', 'null'],
        description: 'Jegyár',
      },
      ticket_url: {
        type: ['string', 'null'],
        description: 'Jegyvásárlás link',
      },
      organizer_contact: {
        type: ['string', 'null'],
        description: 'Szervező elérhetősége',
      },
      event_capacity: {
        type: ['number', 'null'],
        description: 'Maximum résztvevők',
      },
      registration_required: {
        type: 'boolean',
        description: 'Regisztráció szükséges-e',
      },
      performers: {
        type: ['array', 'null'],
        items: { type: 'string' },
        description: 'Fellépők listája',
      },
      include_in_external_api: {
        type: 'boolean',
        description: 'External API-ban megjelenjen-e',
      },
    },
  },
};
