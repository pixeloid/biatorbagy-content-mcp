import { z } from 'zod';
import { getSupabaseClient, ContentRow } from '../supabase/client.js';

/**
 * list_articles tool sémája
 */
export const listArticlesSchema = z.object({
  content_type: z.enum(['news', 'event']).optional().describe('Tartalom típus szűrő: "news" (hír) vagy "event" (esemény)'),
  status: z.enum(['draft', 'received', 'approved', 'published', 'archived']).optional().describe('Státusz szűrő'),
  search: z.string().optional().describe('Keresés a címben és tartalomban'),
  limit: z.number().min(1).max(100).optional().default(20).describe('Visszaadott elemek száma (max 100)'),
  offset: z.number().min(0).optional().default(0).describe('Lapozás offset'),
  date_from: z.string().optional().describe('Dátum szűrő kezdete (ISO formátum)'),
  date_to: z.string().optional().describe('Dátum szűrő vége (ISO formátum)'),
  featured_only: z.boolean().optional().describe('Csak kiemelt cikkek'),
});

export type ListArticlesInput = z.infer<typeof listArticlesSchema>;

/**
 * list_articles tool végrehajtása
 */
export async function listArticles(input: ListArticlesInput): Promise<string> {
  const supabase = getSupabaseClient();

  let query = supabase
    .from('content')
    .select(`
      id,
      title,
      slug,
      excerpt,
      content_type,
      status,
      date_published,
      event_start_datetime,
      homepage_featured,
      created_at,
      updated_at,
      authors (
        id,
        name
      )
    `, { count: 'exact' })
    .is('deleted_at', null)
    .in('content_type', ['news', 'event']);

  // Típus szűrő
  if (input.content_type) {
    query = query.eq('content_type', input.content_type);
  }

  // Státusz szűrő
  if (input.status) {
    query = query.eq('status', input.status);
  }

  // Keresés
  if (input.search) {
    query = query.or(`title.ilike.%${input.search}%,content.ilike.%${input.search}%`);
  }

  // Dátum szűrők
  if (input.date_from) {
    query = query.gte('created_at', input.date_from);
  }
  if (input.date_to) {
    query = query.lte('created_at', input.date_to);
  }

  // Kiemelt szűrő
  if (input.featured_only) {
    query = query.eq('homepage_featured', true);
  }

  // Rendezés és lapozás
  query = query
    .order('created_at', { ascending: false })
    .range(input.offset, input.offset + input.limit - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Hiba a cikkek lekérdezésekor: ${error.message}`);
  }

  const articles = data || [];
  const totalCount = count || 0;

  // Formázott kimenet
  const formattedArticles = articles.map((article: any) => ({
    id: article.id,
    title: article.title,
    slug: article.slug,
    type: article.content_type === 'news' ? 'Hír' : 'Esemény',
    status: formatStatus(article.status),
    excerpt: article.excerpt ? article.excerpt.substring(0, 100) + '...' : '-',
    author: article.authors?.name || 'Nincs szerző',
    date: article.content_type === 'event'
      ? formatDate(article.event_start_datetime)
      : formatDate(article.date_published || article.created_at),
    homepage_featured: article.homepage_featured ? 'Igen' : 'Nem',
    created_at: formatDate(article.created_at),
  }));

  return JSON.stringify({
    success: true,
    total: totalCount,
    showing: articles.length,
    offset: input.offset,
    articles: formattedArticles,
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
  if (!dateString) return '-';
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
export const listArticlesTool = {
  name: 'list_articles',
  description: 'Cikkek (hírek és események) listázása szűrőkkel. Visszaadja a cikkek listáját alapvető információkkal.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      content_type: {
        type: 'string',
        enum: ['news', 'event'],
        description: 'Tartalom típus szűrő: "news" (hír) vagy "event" (esemény)',
      },
      status: {
        type: 'string',
        enum: ['draft', 'received', 'approved', 'published', 'archived'],
        description: 'Státusz szűrő',
      },
      search: {
        type: 'string',
        description: 'Keresés a címben és tartalomban',
      },
      limit: {
        type: 'number',
        description: 'Visszaadott elemek száma (max 100)',
        default: 20,
      },
      offset: {
        type: 'number',
        description: 'Lapozás offset',
        default: 0,
      },
      date_from: {
        type: 'string',
        description: 'Dátum szűrő kezdete (ISO formátum)',
      },
      date_to: {
        type: 'string',
        description: 'Dátum szűrő vége (ISO formátum)',
      },
      featured_only: {
        type: 'boolean',
        description: 'Csak kiemelt cikkek',
      },
    },
  },
};
