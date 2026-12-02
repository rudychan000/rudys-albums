#!/usr/bin/env node
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ALBUMS_JSON_PATH = path.join(ROOT_DIR, 'src', 'data', 'albums.json');
const DB_ID = 'a9d52419-1b4d-41d8-9d1d-3d874fa08a9b';

function slugifyTag(name) {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}-]/gu, '');
}

function sqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replace(/'/g, "''")}'`;
}

function buildStatements(albums) {
  const statements = [];

  albums.forEach((album, index) => {
    const addedAt = album.addedAt ?? new Date().toISOString().slice(0, 10);

    statements.push({
      sql: `INSERT INTO albums (id, title, artist, cover_url, year, note, sort_order, added_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
              title = excluded.title,
              artist = excluded.artist,
              cover_url = excluded.cover_url,
              year = excluded.year,
              note = excluded.note,
              sort_order = excluded.sort_order,
              added_at = excluded.added_at`,
      params: [
        album.id,
        album.title,
        album.artist,
        album.cover,
        album.year ?? null,
        album.note ?? null,
        index,
        addedAt,
      ],
    });

    for (const [platform, url] of Object.entries(album.links ?? {})) {
      if (!url) continue;
      statements.push({
        sql: `INSERT INTO album_links (album_id, platform, url)
              VALUES (?, ?, ?)
              ON CONFLICT(album_id, platform) DO UPDATE SET url = excluded.url`,
        params: [album.id, platform, url],
      });
    }

    if (Array.isArray(album.tags)) {
      for (const tagName of album.tags) {
        const slug = slugifyTag(tagName);
        if (!slug) continue;
        statements.push({
          sql: `INSERT INTO tags (name, slug) VALUES (?, ?) ON CONFLICT(slug) DO NOTHING`,
          params: [tagName.trim(), slug],
        });
        statements.push({
          sql: `INSERT OR IGNORE INTO album_tags (album_id, tag_id)
                SELECT ?, id FROM tags WHERE slug = ?`,
          params: [album.id, slug],
        });
      }
    }
  });

  return statements;
}

function renderInlineSql(stmt) {
  let i = 0;
  return stmt.sql.replace(/\?/g, () => sqlLiteral(stmt.params[i++]));
}

async function main() {
  const isLocal = process.argv.includes('--local');
  const raw = await fs.readFile(ALBUMS_JSON_PATH, 'utf8');
  const albums = JSON.parse(raw);
  const statements = buildStatements(albums);

  if (isLocal) {
    const sqlText = statements.map((s) => `${renderInlineSql(s)};`).join('\n');
    await execFileAsync('cf', ['d1', 'raw', DB_ID, '--local', '--sql', sqlText], {
      cwd: ROOT_DIR,
    });
    console.log(`Synced ${albums.length} albums to D1 (local).`);
    return;
  }

  const tmpFile = path.join(os.tmpdir(), `rudys-albums-sync-${Date.now()}.json`);
  await fs.writeFile(tmpFile, JSON.stringify(statements), 'utf8');

  try {
    await execFileAsync('cf', ['d1', 'query', DB_ID, '--batch', `@${tmpFile}`], {
      cwd: ROOT_DIR,
    });
    console.log(`Synced ${albums.length} albums to D1 (remote).`);
  } finally {
    await fs.rm(tmpFile, { force: true });
  }
}

main().catch((err) => {
  console.error(err.stderr || err.message || err);
  process.exit(1);
});
