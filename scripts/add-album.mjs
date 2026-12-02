#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const ALBUMS_JSON_PATH = path.join(ROOT_DIR, 'src', 'data', 'albums.json');
const COVERS_DIR = path.join(ROOT_DIR, 'public', 'covers');

function parseArgs(argv) {
  const args = {
    url: '',
    artist: '',
    local: false,
    prepend: false,
    clearSamples: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--local') {
      args.local = true;
    } else if (token === '--prepend') {
      args.prepend = true;
    } else if (token === '--clear-samples') {
      args.clearSamples = true;
    } else if (token === '--artist' && argv[i + 1]) {
      args.artist = argv[i + 1];
      i += 1;
    } else if (!token.startsWith('--') && !args.url) {
      args.url = token;
    }
  }

  return args;
}

function normalizeSpotifyAlbumUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error(`Invalid URL: ${rawUrl}`);
  }

  if (!parsed.hostname.includes('spotify.com')) {
    throw new Error('Please provide a valid open.spotify.com album URL.');
  }

  const match = parsed.pathname.match(/\/album\/([a-zA-Z0-9]+)/);
  if (!match) {
    throw new Error('URL does not appear to be a Spotify album link (/album/...).');
  }

  const spotifyId = match[1];
  return {
    spotifyId,
    canonicalUrl: `https://open.spotify.com/album/${spotifyId}`,
  };
}

async function fetchSpotifyOEmbed(canonicalUrl) {
  const endpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(canonicalUrl)}`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`Spotify oEmbed request failed (${res.status} ${res.statusText}).`);
  }
  return res.json();
}

async function tryFetchArtistFromPage(canonicalUrl) {
  try {
    const res = await fetch(canonicalUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
      },
    });
    if (!res.ok) return '';
    const html = await res.text();
    const titleMatch = html.match(/<title>(.*?)<\/title>/i);
    if (!titleMatch) return '';
    // Typical Spotify page title: "Album Name - Album by Artist Name | Spotify"
    const byMatch = titleMatch[1].match(/-\s*(?:Album|EP|Single)\s+by\s+(.+?)\s*\|\s*Spotify/i);
    if (byMatch) {
      return byMatch[1].trim();
    }
    return '';
  } catch {
    return '';
  }
}

async function downloadCoverLocally(imageUrl, spotifyId) {
  const res = await fetch(imageUrl);
  if (!res.ok) {
    throw new Error(`Failed to download cover image (${res.status}).`);
  }
  const contentType = res.headers.get('content-type') || '';
  const ext = contentType.includes('png') ? 'png' : 'jpg';
  const filename = `${spotifyId}.${ext}`;
  const outPath = path.join(COVERS_DIR, filename);

  await fs.mkdir(COVERS_DIR, { recursive: true });
  const buffer = Buffer.from(await res.arrayBuffer());
  await fs.writeFile(outPath, buffer);

  return `./covers/${filename}`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const rawContent = await fs.readFile(ALBUMS_JSON_PATH, 'utf8');
  let albums = JSON.parse(rawContent);

  if (args.clearSamples) {
    const before = albums.length;
    albums = albums.filter((item) => !String(item.id).startsWith('sample-'));
    await fs.writeFile(ALBUMS_JSON_PATH, `${JSON.stringify(albums, null, 2)}\n`, 'utf8');
    console.log(`Removed ${before - albums.length} sample entries.`);
    if (!args.url) return;
  }

  let inputUrl = args.url;
  let rl;

  if (!inputUrl) {
    rl = createInterface({ input: process.stdin, output: process.stdout });
    inputUrl = await rl.question('Paste Spotify album URL: ');
  }

  const { spotifyId, canonicalUrl } = normalizeSpotifyAlbumUrl(inputUrl);

  const duplicate = albums.find(
    (item) => item.id === spotifyId || item.links?.spotify === canonicalUrl,
  );
  if (duplicate) {
    console.log(`Album already exists in albums.json: "${duplicate.title}" (${duplicate.id})`);
    rl?.close();
    return;
  }

  console.log('Fetching metadata from Spotify...');
  const oembed = await fetchSpotifyOEmbed(canonicalUrl);
  const title = oembed.title || 'Untitled Album';

  let artist = args.artist;
  if (!artist) {
    artist = await tryFetchArtistFromPage(canonicalUrl);
  }
  if (!artist && rl) {
    artist = (await rl.question(`Artist name for "${title}" (optional, press Enter to skip): `)).trim();
  }
  rl?.close();

  let cover = oembed.thumbnail_url;
  if (!cover) {
    throw new Error('No cover thumbnail returned by Spotify.');
  }

  if (args.local) {
    console.log('Downloading cover locally...');
    cover = await downloadCoverLocally(cover, spotifyId);
  }

  const entry = {
    id: spotifyId,
    title,
    artist: artist || 'Unknown Artist',
    cover,
    links: {
      spotify: canonicalUrl,
    },
    addedAt: new Date().toISOString().slice(0, 10),
  };

  if (args.prepend) {
    albums.unshift(entry);
  } else {
    albums.push(entry);
  }

  await fs.writeFile(ALBUMS_JSON_PATH, `${JSON.stringify(albums, null, 2)}\n`, 'utf8');
  console.log(`Added "${entry.title}" (${entry.artist}) -> src/data/albums.json`);
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
