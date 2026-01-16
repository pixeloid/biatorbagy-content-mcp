import { z } from 'zod';
import { getSupabaseClient } from '../supabase/client.js';

/**
 * list_authors tool sémája
 */
export const listAuthorsSchema = z.object({
  search: z.string().optional().describe('Keresés a szerző nevében'),
  limit: z.number().min(1).max(100).optional().default(50).describe('Visszaadott elemek száma'),
});

export type ListAuthorsInput = z.infer<typeof listAuthorsSchema>;

/**
 * list_authors tool végrehajtása
 */
export async function listAuthors(input: ListAuthorsInput): Promise<string> {
  const supabase = getSupabaseClient();

  let query = supabase
    .from('authors')
    .select('*')
    .order('name');

  if (input.search) {
    query = query.ilike('name', `%${input.search}%`);
  }

  if (input.limit) {
    query = query.limit(input.limit);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Hiba a szerzők lekérdezésekor: ${error.message}`);
  }

  const authors = (data || []).map(author => ({
    id: author.id,
    name: author.name,
    email: author.email || '-',
    bio: author.bio ? author.bio.substring(0, 100) + (author.bio.length > 100 ? '...' : '') : '-',
    avatar: author.avatar_url ? 'Van' : 'Nincs',
  }));

  return JSON.stringify({
    success: true,
    count: authors.length,
    authors,
    hint: 'Használd az author id-t a create_article vagy update_article toolokban',
  }, null, 2);
}

/**
 * Tool definíció az MCP-hez
 */
export const listAuthorsTool = {
  name: 'list_authors',
  description: 'Szerzők listázása. Használd ezt a toolt, hogy megtudd a szerzők azonosítóit cikk létrehozásához vagy módosításához.',
  inputSchema: {
    type: 'object' as const,
    properties: {
      search: {
        type: 'string',
        description: 'Keresés a szerző nevében',
      },
      limit: {
        type: 'number',
        description: 'Visszaadott elemek száma (max 100)',
        default: 50,
      },
    },
  },
};
