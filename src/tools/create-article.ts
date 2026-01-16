import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';
import { generateSlug, ensureUniqueSlug, generateExcerpt } from '../utils/slug.js';

/**
 * create_article tool sémája
 */
export const createArticleSchema = z.object({
  title: z.string().min(1).describe('Cikk címe (kötelező)'),
  content_type: z.enum(['news', 'event']).describe('Tartalom típus: "news" (hír) vagy "event" (esemény) - kötelező'),
  content: z.string().min(1).describe('Cikk tartalma HTML formátumban (kötelező)'),
  excerpt: z.string().optional().describe('Kivonat/rövid leírás - ha nincs megadva, automatikusan generálódik'),
  slug: z.string().optional().describe('URL slug - ha nincs megadva, automatikusan generálódik a címből'),
  author_id: z.string().uuid().optional().describe('Szerző azonosító (UUID) - használd a list_authors toolt a meglévő szerzők listázásához'),
  category_ids: z.array(z.string().uuid()).optional().describe('Kategória azonosítók tömbje - használd a list_categories toolt a meglévő kategóriák listázásához'),
  location_ids: z.array(z.string().uuid()).optional().describe('Helyszín azonosítók tömbje - eseményeknél kötelező'),
  featured_image_url: z.string().url().optional().describe('Kiemelt kép URL'),

  // Esemény specifikus mezők
  event_start_datetime: z.string().optional().describe('Esemény kezdete ISO formátumban (pl. 2024-12-15T18:00:00) - eseményeknél kötelező'),
  event_end_datetime: z.string().optional().describe('Esemény vége ISO formátumban'),
  event_location_details: z.string().optional().describe('Helyszín részletek (pl. terem, cím)'),
  ticket_price: z.string().optional().describe('Jegyár (pl. "2000 Ft", "Ingyenes")'),
  ticket_url: z.string().url().optional().describe('Jegyvásárlás link'),
  organizer_contact: z.string().optional().describe('Szervező elérhetősége'),
  event_capacity: z.number().optional().describe('Maximum résztvevők száma'),
  registration_required: z.boolean().optional().describe('Regisztráció szükséges-e'),
  performers: z.array(z.string()).optional().describe('Fellépők listája'),

  // Opcionális mezők
  status: z.enum(['draft', 'received', 'approved', 'published']).optional().default('draft').describe('Státusz - alapértelmezett: draft'),
  include_in_external_api: z.boolean().optional().default(true).describe('Megjelenjen-e az external API-ban'),
});

export type CreateArticleInput = z.infer<typeof createArticleSchema>;

/**
 * create_article tool végrehajtása
 */
export async function createArticle(input: CreateArticleInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Eseményeknél validáció
  if (input.content_type === 'event') {
    if (!input.event_start_datetime) {
      return JSON.stringify({
        success: false,
        error: 'Eseményeknél kötelező megadni az esemény kezdő dátumát (event_start_datetime)',
        hint: 'Add meg az event_start_datetime mezőt ISO formátumban, pl: "2024-12-15T18:00:00"',
      }, null, 2);
    }
    if (!input.location_ids || input.location_ids.length === 0) {
      return JSON.stringify({
        success: false,
        error: 'Eseményeknél kötelező megadni legalább egy helyszínt',
        hint: 'Használd a list_categories toolt a helyszínek listázásához, majd add meg a location_ids mezőt',
      }, null, 2);
    }
  }

  // Slug generálás vagy ellenőrzés
  let slug = input.slug || generateSlug(input.title);

  // Meglévő slug-ok lekérdezése az egyediség biztosításához
  const { data: existingSlugs } = await supabase
    .from('content')
    .select('slug')
    .is('deleted_at', null);

  const slugList = (existingSlugs || []).map(item => item.slug);
  slug = ensureUniqueSlug(slug, slugList);

  // Kivonat generálás ha nincs megadva
  const excerpt = input.excerpt || generateExcerpt(input.content);

  // Cikk létrehozása
  const contentData = {
    title: input.title,
    slug,
    content: input.content,
    excerpt,
    description: excerpt,
    content_type: input.content_type,
    status: input.status || 'draft',
    language: 'hu',
    author_id: input.author_id || null,
    featured_image_url: input.featured_image_url || null,
    include_in_external_api: input.include_in_external_api ?? true,

    // Esemény mezők
    event_start_datetime: input.event_start_datetime || null,
    event_end_datetime: input.event_end_datetime || null,
    event_location_details: input.event_location_details || null,
    ticket_price: input.ticket_price || null,
    ticket_url: input.ticket_url || null,
    organizer_contact: input.organizer_contact || null,
    event_capacity: input.event_capacity || null,
    registration_required: input.registration_required || false,
    performers: input.performers || null,
  };

  const { data: article, error } = await supabase
    .from('content')
    .insert([contentData])
    .select()
    .single();

  if (error) {
    throw new Error(`Hiba a cikk létrehozásakor: ${error.message}`);
  }

  // Kategóriák hozzáadása
  if (input.category_ids && input.category_ids.length > 0) {
    const categoryLinks = input.category_ids.map(categoryId => ({
      content_id: article.id,
      category_id: categoryId,
    }));

    const { error: catError } = await supabase
      .from('content_categories')
      .insert(categoryLinks);

    if (catError) {
      console.error('Kategória hozzáadási hiba:', catError);
    }
  }

  // Helyszínek hozzáadása
  if (input.location_ids && input.location_ids.length > 0) {
    const locationLinks = input.location_ids.map(locationId => ({
      content_id: article.id,
      location_id: locationId,
    }));

    const { error: locError } = await supabase
      .from('content_locations')
      .insert(locationLinks);

    if (locError) {
      console.error('Helyszín hozzáadási hiba:', locError);
    }
  }

  return JSON.stringify({
    success: true,
    message: `${input.content_type === 'news' ? 'Hír' : 'Esemény'} sikeresen létrehozva`,
    article: {
      id: article.id,
      title: article.title,
      slug: article.slug,
      status: article.status,
      type: input.content_type === 'news' ? 'Hír' : 'Esemény',
    },
    next_steps: article.status === 'draft' ? [
      'A cikk piszkozat státuszban van',
      'Használd a proofread_article toolt a szöveg ellenőrzéséhez',
      'Használd a publish_article toolt a publikáláshoz',
    ] : [],
  }, null, 2);
}

/**
 * Tool definíció az MCP-hez
 */
export const createArticleTool = {
  name: 'create_article',
  description: `Új cikk (hír vagy esemény) létrehozása.

KÖTELEZŐ MEZŐK:
- title: Cikk címe
- content_type: "news" (hír) vagy "event" (esemény)
- content: Tartalom HTML formátumban

ESEMÉNYEKNÉL TOVÁBBI KÖTELEZŐ MEZŐK:
- event_start_datetime: Esemény kezdete (ISO formátum)
- location_ids: Helyszín azonosítók (használd előtte a list_categories toolt)

A slug és excerpt automatikusan generálódik, de megadható manuálisan is.`,
  inputSchema: {
    type: 'object' as const,
    required: ['title', 'content_type', 'content'],
    properties: {
      title: {
        type: 'string',
        description: 'Cikk címe',
      },
      content_type: {
        type: 'string',
        enum: ['news', 'event'],
        description: 'Tartalom típus',
      },
      content: {
        type: 'string',
        description: 'Tartalom HTML formátumban',
      },
      excerpt: {
        type: 'string',
        description: 'Kivonat - automatikusan generálódik ha nincs megadva',
      },
      slug: {
        type: 'string',
        description: 'URL slug - automatikusan generálódik ha nincs megadva',
      },
      author_id: {
        type: 'string',
        description: 'Szerző UUID - list_authors tool használata ajánlott',
      },
      category_ids: {
        type: 'array',
        items: { type: 'string' },
        description: 'Kategória UUID-k tömbje',
      },
      location_ids: {
        type: 'array',
        items: { type: 'string' },
        description: 'Helyszín UUID-k tömbje - eseményeknél kötelező',
      },
      featured_image_url: {
        type: 'string',
        description: 'Kiemelt kép URL',
      },
      event_start_datetime: {
        type: 'string',
        description: 'Esemény kezdete ISO formátumban - eseményeknél kötelező',
      },
      event_end_datetime: {
        type: 'string',
        description: 'Esemény vége ISO formátumban',
      },
      event_location_details: {
        type: 'string',
        description: 'Helyszín részletek',
      },
      ticket_price: {
        type: 'string',
        description: 'Jegyár',
      },
      ticket_url: {
        type: 'string',
        description: 'Jegyvásárlás link',
      },
      organizer_contact: {
        type: 'string',
        description: 'Szervező elérhetősége',
      },
      event_capacity: {
        type: 'number',
        description: 'Maximum résztvevők',
      },
      registration_required: {
        type: 'boolean',
        description: 'Regisztráció szükséges-e',
      },
      performers: {
        type: 'array',
        items: { type: 'string' },
        description: 'Fellépők listája',
      },
      status: {
        type: 'string',
        enum: ['draft', 'received', 'approved', 'published'],
        description: 'Státusz - alapértelmezett: draft',
      },
      include_in_external_api: {
        type: 'boolean',
        description: 'External API-ban megjelenjen-e',
      },
    },
  },
};
