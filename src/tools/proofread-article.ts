import { z } from 'zod';
import Anthropic from '@anthropic-ai/sdk';
import { getSupabaseClient } from '../supabase/client.js';
import { config } from '../config.js';
import { createProofreadPrompt } from '../prompts/biatorbagy-style.js';

/**
 * proofread_article tool sémája
 */
export const proofreadArticleSchema = z.object({
  id: z.string().uuid().optional().describe('Cikk azonosító - ha megadod, a cikk tartalmát ellenőrzi'),
  title: z.string().optional().describe('Cím - közvetlen szöveg ellenőrzéshez'),
  content: z.string().optional().describe('Tartalom - közvetlen szöveg ellenőrzéshez'),
  content_type: z.enum(['news', 'event']).optional().default('news').describe('Tartalom típus a stílus javaslatok finomításához'),
}).refine(data => data.id || (data.title && data.content), {
  message: 'Add meg az id-t VAGY a title és content párost',
});

export type ProofreadArticleInput = z.infer<typeof proofreadArticleSchema>;

/**
 * proofread_article tool végrehajtása
 */
export async function proofreadArticle(input: ProofreadArticleInput): Promise<string> {
  // API kulcs ellenőrzése
  if (!config.anthropic.apiKey) {
    return JSON.stringify({
      success: false,
      error: 'Az ANTHROPIC_API_KEY nincs beállítva',
      hint: 'Állítsd be az ANTHROPIC_API_KEY környezeti változót a korrektúra funkcióhoz',
    }, null, 2);
  }

  let title: string;
  let content: string;
  let contentType: string;
  let articleId: string | undefined;

  if (input.id) {
    // Cikk lekérdezése
    const supabase = getSupabaseClient();
    const { data: article, error } = await supabase
      .from('content')
      .select('id, title, content, content_type')
      .eq('id', input.id)
      .is('deleted_at', null)
      .single();

    if (error || !article) {
      return JSON.stringify({
        success: false,
        error: 'Cikk nem található',
        hint: 'Ellenőrizd az id-t, vagy használd a list_articles toolt',
      }, null, 2);
    }

    title = article.title;
    content = article.content || '';
    contentType = article.content_type;
    articleId = article.id;
  } else {
    title = input.title!;
    content = input.content!;
    contentType = input.content_type || 'news';
  }

  if (!content || content.trim().length === 0) {
    return JSON.stringify({
      success: false,
      error: 'A cikk tartalma üres',
      hint: 'Nincs mit ellenőrizni - először adj hozzá tartalmat a cikkhez',
    }, null, 2);
  }

  // Anthropic kliens létrehozása
  const anthropic = new Anthropic({
    apiKey: config.anthropic.apiKey,
  });

  // Prompt előkészítése
  const prompt = createProofreadPrompt(title, content, contentType);

  try {
    // Claude API hívás
    const message = await anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
    });

    // Válasz feldolgozása
    const responseText = message.content
      .filter(block => block.type === 'text')
      .map(block => (block as any).text)
      .join('\n');

    return JSON.stringify({
      success: true,
      article_id: articleId,
      title: title,
      content_type: contentType === 'news' ? 'Hír' : 'Esemény',
      review: responseText,
      hint: 'Ha elfogadod a javaslatokat, használd az update_article toolt a módosítások alkalmazásához',
    }, null, 2);
  } catch (error: any) {
    throw new Error(`Hiba a korrektúra során: ${error.message}`);
  }
}

/**
 * Tool definíció az MCP-hez
 */
export const proofreadArticleTool = {
  name: 'proofread_article',
  description: `AI-alapú korrektúra és stílus javaslatok biatorbágyi helyi hangvételben.

HASZNÁLAT:
1. Meglévő cikk ellenőrzése: add meg az id-t
2. Közvetlen szöveg ellenőrzése: add meg a title és content párost

A KORREKTÚRA TARTALMAZZA:
- Helyesírás és nyelvtan ellenőrzés
- Stílus javaslatok a biatorbágyi helyi hangvételnek megfelelően
- Közérthetőségi javaslatok
- Javított szöveg javaslat

FONTOS: Ez a funkció az Anthropic API-t használja, szükséges az ANTHROPIC_API_KEY beállítása.`,
  inputSchema: {
    type: 'object' as const,
    properties: {
      id: {
        type: 'string',
        description: 'Cikk azonosító',
      },
      title: {
        type: 'string',
        description: 'Cím közvetlen ellenőrzéshez',
      },
      content: {
        type: 'string',
        description: 'Tartalom közvetlen ellenőrzéshez',
      },
      content_type: {
        type: 'string',
        enum: ['news', 'event'],
        description: 'Tartalom típus',
      },
    },
  },
};
