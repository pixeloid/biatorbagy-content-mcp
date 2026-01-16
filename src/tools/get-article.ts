import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';

/**
 * get_article tool sémája
 */
export const getArticleSchema = z.object({
  id: z.string().optional().describe('Cikk azonosító (UUID)'),
  slug: z.string().optional().describe('Cikk URL slug'),
}).refine(data => data.id || data.slug, {
  message: 'Legalább az id vagy a slug megadása kötelező',
});

export type GetArticleInput = z.infer<typeof getArticleSchema>;

/**
 * get_article tool végrehajtása
 */
export async function getArticle(input: GetArticleInput): Promise<string> {
  const supabase = getSupabaseClient();

  // Cikk lekérdezése
  let query = supabase
    .from('content')
    .select(`
      *,
      authors (
        id,
        name,
        email,
        bio,
        avatar_url
      )
    `)
    .is('deleted_at', null)
    .in('content_type', ['news', 'event']);

  if (input.id) {
    query = query.eq('id', input.id);
  } else if (input.slug) {
    query = query.eq('slug', input.slug);
  }

  const { data: article, error } = await query.single();

  if (error) {
    if (error.code === 'PGRST116') {
      throw new Error('Cikk nem található');
    }
    throw new Error(`Hiba a cikk lekérdezésekor: ${error.message}`);
  }

  // Kategóriák lekérdezése
  const { data: categoriesData } = await supabase
    .from('content_categories')
    .select(`
      categories (
        id,
        name,
        description
      )
    `)
    .eq('content_id', article.id);

  const categories = (categoriesData as any[])?.map(cc => cc.categories) || [];

  // Helyszínek lekérdezése
  const { data: locationsData } = await supabase
    .from('content_locations')
    .select(`
      locations (
        id,
        name,
        address,
        description
      )
    `)
    .eq('content_id', article.id);

  const locations = (locationsData as any[])?.map(cl => cl.locations) || [];

  // Formázott kimenet
  const formattedArticle = {
    id: article.id,
    title: article.title,
    slug: article.slug,
    type: article.content_type === 'news' ? 'Hír' : 'Esemény',
    status: formatStatus(article.status),
    content: article.content,
    excerpt: article.excerpt,
    description: article.description,

    // Szerző
    author: article.authors ? {
      id: article.authors.id,
      name: article.authors.name,
      email: article.authors.email,
    } : null,

    // Kategóriák és helyszínek
    categories: categories.map((c: any) => ({ id: c.id, name: c.name })),
    locations: locations.map((l: any) => ({ id: l.id, name: l.name, address: l.address })),

    // Képek
    images: {
      featured: article.featured_image_url,
      thumbnail: article.thumbnail_image_url,
      header: article.header_image_url,
      wide: article.wide_image_url,
      original: article.original_image_url,
    },

    // Dátumok
    dates: {
      published: formatDate(article.date_published),
      created: formatDate(article.created_at),
      updated: formatDate(article.updated_at),
    },

    // Főoldali megjelenés
    homepage: {
      featured: article.homepage_featured || false,
      rank: article.homepage_rank,
    },

    // Egyéb
    include_in_external_api: article.include_in_external_api,
    metadata: article.metadata,
  };

  // Esemény specifikus mezők
  if (article.content_type === 'event') {
    Object.assign(formattedArticle, {
      event: {
        start: formatDate(article.event_start_datetime),
        end: formatDate(article.event_end_datetime),
        location_details: article.event_location_details,
        ticket_price: article.ticket_price,
        ticket_url: article.ticket_url,
        organizer_contact: article.organizer_contact,
        capacity: article.event_capacity,
        registration_required: article.registration_required,
        performers: article.performers,
      },
    });
  }

  return JSON.stringify({
    success: true,
    article: formattedArticle,
  }, null, 2);
}

/**
 * Státusz formázása magyarra
 */
function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    'draft': 'Piszkozat',
    'received': 'Beérkezett',
    'approved': 'Jóváhagyott',
    'published': 'Publikált',
    'archived': 'Archivált',
  };
  return statusMap[status] || status;
}

/**
 * Dátum formázása magyarul
 */
function formatDate(dateString: string | null): string {
  if (!dateString) return null as any;
  const date = new Date(dateString);
  return date.toLocaleDateString('hu-HU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Tool definíció az MCP-hez
 */
export const getArticleTool = {
  name: 'get_article',
  description: 'Egy cikk teljes adatainak lekérése ID vagy slug alapján. Visszaadja a cikk összes mezőjét, beleértve a tartalomat, szerzőt, kategóriákat, helyszíneket és esemény adatokat.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string',
        description: 'Cikk azonosító (UUID)',
      },
      slug: {
        type: 'string',
        description: 'Cikk URL slug',
      },
    },
  },
};
