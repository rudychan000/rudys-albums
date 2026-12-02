-- Albums table (core metadata + manual curation order + future notes)
CREATE TABLE IF NOT EXISTS albums (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  cover_url TEXT NOT NULL,
  year INTEGER,
  note TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  added_at TEXT NOT NULL
);

-- Multi-platform playback links (spotify, appleMusic, youtubeMusic, etc.)
CREATE TABLE IF NOT EXISTS album_links (
  album_id TEXT NOT NULL,
  platform TEXT NOT NULL,
  url TEXT NOT NULL,
  PRIMARY KEY (album_id, platform),
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE
);

-- Reserved for future categories / tags
CREATE TABLE IF NOT EXISTS tags (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE TABLE IF NOT EXISTS album_tags (
  album_id TEXT NOT NULL,
  tag_id INTEGER NOT NULL,
  PRIMARY KEY (album_id, tag_id),
  FOREIGN KEY (album_id) REFERENCES albums(id) ON DELETE CASCADE,
  FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_albums_sort_order ON albums(sort_order ASC, added_at DESC);
CREATE INDEX IF NOT EXISTS idx_album_tags_tag_id ON album_tags(tag_id);
