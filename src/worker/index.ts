import { env } from 'cloudflare:workers';
import type { Album, MusicPlatform } from '../types/album';

interface AlbumRow {
  id: string;
  title: string;
  artist: string;
  cover_url: string;
  year: number | null;
  note: string | null;
  sort_order: number;
  added_at: string;
}

interface LinkRow {
  album_id: string;
  platform: string;
  url: string;
}

interface TagRow {
  album_id: string;
  name: string;
}

interface TagSummaryRow {
  name: string;
  slug: string;
  count: number;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
}

async function handleGetAlbums(tagSlug: string | null): Promise<Response> {
  const albumStmt = tagSlug
    ? env.DB.prepare(
        `SELECT a.id, a.title, a.artist, a.cover_url, a.year, a.note, a.sort_order, a.added_at
         FROM albums a
         INNER JOIN album_tags at ON at.album_id = a.id
         INNER JOIN tags t ON t.id = at.tag_id
         WHERE t.slug = ?
         ORDER BY a.sort_order ASC, a.added_at DESC`,
      ).bind(tagSlug)
    : env.DB.prepare(
        `SELECT id, title, artist, cover_url, year, note, sort_order, added_at
         FROM albums
         ORDER BY sort_order ASC, added_at DESC`,
      );

  const [albumsRes, linksRes, tagsRes] = await env.DB.batch([
    albumStmt,
    env.DB.prepare('SELECT album_id, platform, url FROM album_links'),
    env.DB.prepare(
      `SELECT at.album_id, t.name
       FROM album_tags at
       INNER JOIN tags t ON t.id = at.tag_id
       ORDER BY t.name ASC`,
    ),
  ]);

  const linksByAlbum = new Map<string, Partial<Record<MusicPlatform, string>>>();
  for (const row of (linksRes.results ?? []) as LinkRow[]) {
    const existing = linksByAlbum.get(row.album_id) ?? {};
    existing[row.platform as MusicPlatform] = row.url;
    linksByAlbum.set(row.album_id, existing);
  }

  const tagsByAlbum = new Map<string, string[]>();
  for (const row of (tagsRes.results ?? []) as TagRow[]) {
    const existing = tagsByAlbum.get(row.album_id) ?? [];
    existing.push(row.name);
    tagsByAlbum.set(row.album_id, existing);
  }

  const albums: Album[] = ((albumsRes.results ?? []) as AlbumRow[]).map((row) => {
    const albumTags = tagsByAlbum.get(row.id);
    return {
      id: row.id,
      title: row.title,
      artist: row.artist,
      cover: row.cover_url,
      links: linksByAlbum.get(row.id) ?? {},
      ...(row.year !== null ? { year: row.year } : {}),
      ...(albumTags && albumTags.length > 0 ? { tags: albumTags } : {}),
      ...(row.note ? { note: row.note } : {}),
      addedAt: row.added_at,
    };
  });

  return jsonResponse({ albums });
}

async function handleGetTags(): Promise<Response> {
  const res = await env.DB.prepare(
    `SELECT t.name, t.slug, COUNT(at.album_id) AS count
     FROM tags t
     LEFT JOIN album_tags at ON at.tag_id = t.id
     GROUP BY t.id
     ORDER BY t.name ASC`,
  ).all<TagSummaryRow>();

  return jsonResponse({ tags: res.results ?? [] });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/api/albums') {
      const tagSlug = url.searchParams.get('tag');
      return handleGetAlbums(tagSlug);
    }

    if (request.method === 'GET' && url.pathname === '/api/tags') {
      return handleGetTags();
    }

    if (url.pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Not found' }, 404);
    }

    return new Response('Not found', { status: 404 });
  },
} satisfies ExportedHandler;
