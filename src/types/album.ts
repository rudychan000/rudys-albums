export type MusicPlatform =
  | 'spotify'
  | 'appleMusic'
  | 'youtubeMusic'
  | 'tidal'
  | 'bandcamp'
  | 'netease';

export interface Album {
  id: string;
  title: string;
  artist: string;
  cover: string;
  links: Partial<Record<MusicPlatform, string>>;

  // Reserved for future expansion (not rendered in the current pure-cover view)
  year?: number;
  tags?: string[];
  note?: string;
  addedAt?: string;
}

export interface SiteConfig {
  title: string;
  defaultPlatform: MusicPlatform;
  fallbackPlatforms: MusicPlatform[];
}
