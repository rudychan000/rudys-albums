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

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function extractMetaContent(html: string, propertyName: string): string {
  const pattern = new RegExp(
    `<meta\\s+(?:property|name)="${propertyName}"\\s+content="([^"]*)"`,
    'i',
  );
  const match = html.match(pattern);
  return match ? decodeHtmlEntities(match[1]) : '';
}

function parseSpotifyAlbumUrl(rawInput: string): { id: string; canonicalUrl: string } | null {
  const trimmed = rawInput.trim();
  const uriMatch = trimmed.match(/^spotify:album:([a-zA-Z0-9]+)$/);
  if (uriMatch) {
    return {
      id: uriMatch[1],
      canonicalUrl: `https://open.spotify.com/album/${uriMatch[1]}`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (!parsed.hostname.includes('spotify.com')) {
    return null;
  }

  const pathMatch = parsed.pathname.match(/\/album\/([a-zA-Z0-9]+)/);
  if (!pathMatch) {
    return null;
  }

  return {
    id: pathMatch[1],
    canonicalUrl: `https://open.spotify.com/album/${pathMatch[1]}`,
  };
}

async function handleCreateAlbum(request: Request): Promise<Response> {
  let body: { url?: unknown };
  try {
    body = (await request.json()) as { url?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  if (typeof body.url !== 'string' || !body.url.trim()) {
    return jsonResponse({ error: 'Please enter a Spotify album link.' }, 400);
  }

  const parsed = parseSpotifyAlbumUrl(body.url);
  if (!parsed) {
    return jsonResponse({ error: 'Please enter a valid Spotify album URL (/album/...).' }, 400);
  }

  const existing = await env.DB.prepare('SELECT id, title FROM albums WHERE id = ?')
    .bind(parsed.id)
    .first<{ id: string; title: string }>();

  if (existing) {
    return jsonResponse(
      { error: `Already on your wall: ${existing.title}` },
      409,
    );
  }

  const oembedEndpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(parsed.canonicalUrl)}`;
  const [oembedResult, pageResult] = await Promise.allSettled([
    fetch(oembedEndpoint),
    fetch(parsed.canonicalUrl, { headers: { 'user-agent': 'Mozilla/5.0' } }),
  ]);

  if (oembedResult.status !== 'fulfilled' || !oembedResult.value.ok) {
    return jsonResponse({ error: 'Could not fetch album details from Spotify.' }, 502);
  }

  const oembed = (await oembedResult.value.json()) as {
    title?: string;
    thumbnail_url?: string;
  };

  let html = '';
  if (pageResult.status === 'fulfilled' && pageResult.value.ok) {
    html = await pageResult.value.text();
  }

  const ogImage = html ? extractMetaContent(html, 'og:image') : '';
  const ogDesc = html ? extractMetaContent(html, 'og:description') : '';
  const ogTitle = html ? extractMetaContent(html, 'og:title') : '';

  let artist = '';
  let year: number | null = null;
  if (ogDesc) {
    const parts = ogDesc.split('·').map((part) => part.trim());
    if (parts[0]) artist = parts[0];
    const yearPart = parts.find((part) => /^\d{4}$/.test(part));
    if (yearPart) year = Number(yearPart);
  }

  if (!artist && ogTitle) {
    const byMatch = ogTitle.match(
      /-\s*(?:Album|EP|Single|Compilation)\s+by\s+(.+?)\s*\|\s*Spotify/i,
    );
    if (byMatch) artist = byMatch[1].trim();
  }

  let cover = ogImage || oembed.thumbnail_url || '';
  if (cover.includes('ab67616d00001e02')) {
    cover = cover.replace('ab67616d00001e02', 'ab67616d0000b273');
  }

  if (!cover) {
    return jsonResponse({ error: 'Spotify did not return a cover image for this album.' }, 502);
  }

  const title = oembed.title?.trim() || 'Untitled Album';
  const finalArtist = artist || 'Unknown Artist';
  const addedAt = new Date().toISOString().slice(0, 10);

  const minRow = await env.DB.prepare(
    'SELECT COALESCE(MIN(sort_order), 1) - 1 AS next_order FROM albums',
  ).first<{ next_order: number }>();
  const sortOrder = minRow?.next_order ?? 0;

  await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO albums (id, title, artist, cover_url, year, note, sort_order, added_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
    ).bind(parsed.id, title, finalArtist, cover, year, sortOrder, addedAt),
    env.DB.prepare(
      `INSERT INTO album_links (album_id, platform, url)
       VALUES (?, 'spotify', ?)`,
    ).bind(parsed.id, parsed.canonicalUrl),
  ]);

  const album: Album = {
    id: parsed.id,
    title,
    artist: finalArtist,
    cover,
    links: { spotify: parsed.canonicalUrl },
    ...(year !== null ? { year } : {}),
    addedAt,
  };

  return jsonResponse({ album }, 201);
}

async function handleUpdateOrder(request: Request): Promise<Response> {
  let body: { ids?: unknown };
  try {
    body = (await request.json()) as { ids?: unknown };
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  if (!Array.isArray(body.ids) || body.ids.length === 0) {
    return jsonResponse({ error: 'ids must be a non-empty array' }, 400);
  }

  const ids = body.ids.filter((id): id is string => typeof id === 'string' && id.length > 0);
  if (ids.length !== body.ids.length) {
    return jsonResponse({ error: 'All ids must be non-empty strings' }, 400);
  }

  const statements = ids.map((id, index) =>
    env.DB.prepare('UPDATE albums SET sort_order = ? WHERE id = ?').bind(index, id),
  );

  await env.DB.batch(statements);
  return jsonResponse({ ok: true, count: ids.length });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/api/albums') {
      const tagSlug = url.searchParams.get('tag');
      return handleGetAlbums(tagSlug);
    }

    if (request.method === 'POST' && url.pathname === '/api/albums') {
      return handleCreateAlbum(request);
    }

    if (request.method === 'PUT' && url.pathname === '/api/albums/order') {
      return handleUpdateOrder(request);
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
