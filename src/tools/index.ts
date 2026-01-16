/**
 * Tool regisztráció és export
 */

// Tool imports
import { listArticles as listArticlesFn, listArticlesTool, listArticlesSchema } from './list-articles.js';
import { getArticle as getArticleFn, getArticleTool, getArticleSchema } from './get-article.js';
import { createArticle as createArticleFn, createArticleTool, createArticleSchema } from './create-article.js';
import { updateArticle as updateArticleFn, updateArticleTool, updateArticleSchema } from './update-article.js';
import { publishArticle as publishArticleFn, publishArticleTool, publishArticleSchema } from './publish-article.js';
import { uploadImage as uploadImageFn, uploadImageTool, uploadImageSchema } from './upload-image.js';
import { proofreadArticle as proofreadArticleFn, proofreadArticleTool, proofreadArticleSchema } from './proofread-article.js';
import { listAuthors as listAuthorsFn, listAuthorsTool, listAuthorsSchema } from './list-authors.js';
import { listCategories as listCategoriesFn, listCategoriesTool, listCategoriesSchema } from './list-categories.js';
import { getHomepageStatus as getHomepageStatusFn, getHomepageStatusTool, getHomepageStatusSchema } from './homepage-status.js';

// Re-exports
export { listArticlesFn as listArticles, listArticlesTool, listArticlesSchema };
export { getArticleFn as getArticle, getArticleTool, getArticleSchema };
export { createArticleFn as createArticle, createArticleTool, createArticleSchema };
export { updateArticleFn as updateArticle, updateArticleTool, updateArticleSchema };
export { publishArticleFn as publishArticle, publishArticleTool, publishArticleSchema };
export { uploadImageFn as uploadImage, uploadImageTool, uploadImageSchema };
export { proofreadArticleFn as proofreadArticle, proofreadArticleTool, proofreadArticleSchema };
export { listAuthorsFn as listAuthors, listAuthorsTool, listAuthorsSchema };
export { listCategoriesFn as listCategories, listCategoriesTool, listCategoriesSchema };
export { getHomepageStatusFn as getHomepageStatus, getHomepageStatusTool, getHomepageStatusSchema };

/**
 * Összes tool definíció az MCP szerverhez
 */
export const allTools = [
  {
    name: 'list_articles',
    description: 'Cikkek (hírek és események) listázása szűrőkkel. Visszaadja a cikkek listáját alapvető információkkal.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        content_type: {
          type: 'string',
          enum: ['news', 'event'],
          description: 'Tartalom típus: "news" vagy "event"',
        },
        status: {
          type: 'string',
          enum: ['draft', 'received', 'approved', 'published', 'archived'],
          description: 'Státusz szűrő',
        },
        search: {
          type: 'string',
          description: 'Keresés címben/tartalomban',
        },
        limit: {
          type: 'number',
          description: 'Max elemszám (1-100)',
        },
        offset: {
          type: 'number',
          description: 'Lapozás offset',
        },
        featured_only: {
          type: 'boolean',
          description: 'Csak kiemelt cikkek',
        },
      },
    },
  },
  {
    name: 'get_article',
    description: 'Egy cikk teljes adatainak lekérése ID vagy slug alapján.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Cikk UUID' },
        slug: { type: 'string', description: 'Cikk URL slug' },
      },
    },
  },
  {
    name: 'create_article',
    description: 'Új cikk létrehozása. Kötelező: title, content_type, content. Eseményeknél: event_start_datetime, location_ids.',
    inputSchema: {
      type: 'object' as const,
      required: ['title', 'content_type', 'content'],
      properties: {
        title: { type: 'string', description: 'Cím' },
        content_type: { type: 'string', enum: ['news', 'event'], description: 'Típus' },
        content: { type: 'string', description: 'Tartalom HTML' },
        excerpt: { type: 'string', description: 'Kivonat' },
        author_id: { type: 'string', description: 'Szerző UUID' },
        category_ids: { type: 'array', items: { type: 'string' }, description: 'Kategória UUID-k' },
        location_ids: { type: 'array', items: { type: 'string' }, description: 'Helyszín UUID-k' },
        event_start_datetime: { type: 'string', description: 'Esemény kezdete ISO' },
        event_end_datetime: { type: 'string', description: 'Esemény vége ISO' },
        event_location_details: { type: 'string', description: 'Helyszín részletek' },
        ticket_price: { type: 'string', description: 'Jegyár' },
        status: { type: 'string', enum: ['draft', 'published'], description: 'Státusz' },
      },
    },
  },
  {
    name: 'update_article',
    description: 'Meglévő cikk módosítása. Kötelező: id. A többi mező opcionális.',
    inputSchema: {
      type: 'object' as const,
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Cikk UUID' },
        title: { type: 'string', description: 'Új cím' },
        content: { type: 'string', description: 'Új tartalom' },
        excerpt: { type: 'string', description: 'Új kivonat' },
        author_id: { type: ['string', 'null'], description: 'Szerző' },
        category_ids: { type: 'array', items: { type: 'string' }, description: 'Kategóriák' },
        location_ids: { type: 'array', items: { type: 'string' }, description: 'Helyszínek' },
      },
    },
  },
  {
    name: 'publish_article',
    description: 'Cikk publikálása, opcionális főoldali kiemelés. Használd előtte a get_homepage_status-t!',
    inputSchema: {
      type: 'object' as const,
      required: ['id'],
      properties: {
        id: { type: 'string', description: 'Cikk UUID' },
        homepage_position: { type: 'number', description: 'Főoldali pozíció (1-7, 0=nincs)' },
        date_published: { type: 'string', description: 'Publikálás időpontja ISO' },
      },
    },
  },
  {
    name: 'upload_image',
    description: 'Kép feltöltése fájlból vagy URL-ből, opcionális cikkhez csatolás.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        file_path: { type: 'string', description: 'Lokális fájl elérési út' },
        image_url: { type: 'string', description: 'Kép URL' },
        article_id: { type: 'string', description: 'Cikk UUID a csatoláshoz' },
        image_type: { type: 'string', enum: ['featured', 'thumbnail', 'header', 'wide', 'gallery'], description: 'Kép típus' },
      },
    },
  },
  {
    name: 'proofread_article',
    description: 'AI korrektúra és stílus javaslatok biatorbágyi hangvételben.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        id: { type: 'string', description: 'Cikk UUID' },
        title: { type: 'string', description: 'Cím közvetlen ellenőrzéshez' },
        content: { type: 'string', description: 'Tartalom közvetlen ellenőrzéshez' },
        content_type: { type: 'string', enum: ['news', 'event'], description: 'Típus' },
      },
    },
  },
  {
    name: 'list_authors',
    description: 'Szerzők listázása a cikk létrehozáshoz/módosításhoz.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        search: { type: 'string', description: 'Keresés névben' },
        limit: { type: 'number', description: 'Max elemszám' },
      },
    },
  },
  {
    name: 'list_categories',
    description: 'Kategóriák és helyszínek listázása.',
    inputSchema: {
      type: 'object' as const,
      properties: {
        search: { type: 'string', description: 'Keresés' },
        include_locations: { type: 'boolean', description: 'Helyszíneket is', default: true },
      },
    },
  },
  {
    name: 'get_homepage_status',
    description: 'Főoldal pozíciók állapota (szabad/foglalt). Használd publish előtt!',
    inputSchema: {
      type: 'object' as const,
      properties: {},
    },
  },
];

/**
 * Tool handler - végrehajtja a megfelelő toolt a név alapján
 */
export async function handleToolCall(name: string, args: Record<string, unknown>): Promise<string> {
  switch (name) {
    case 'list_articles':
      return listArticlesFn(args as any);
    case 'get_article':
      return getArticleFn(args as any);
    case 'create_article':
      return createArticleFn(args as any);
    case 'update_article':
      return updateArticleFn(args as any);
    case 'publish_article':
      return publishArticleFn(args as any);
    case 'upload_image':
      return uploadImageFn(args as any);
    case 'proofread_article':
      return proofreadArticleFn(args as any);
    case 'list_authors':
      return listAuthorsFn(args as any);
    case 'list_categories':
      return listCategoriesFn(args as any);
    case 'get_homepage_status':
      return getHomepageStatusFn(args as any);
    default:
      throw new Error(`Ismeretlen tool: ${name}`);
  }
}
