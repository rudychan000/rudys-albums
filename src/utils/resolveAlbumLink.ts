import type { Album, MusicPlatform } from '../types/album';
import { siteConfig } from '../config/site';

/**
 * Resolves the outbound playback URL for an album using the configured
 * primary platform, falling back cleanly to any other available platform.
 */
export function resolveAlbumLink(
  album: Album,
  preferredPlatform: MusicPlatform = siteConfig.defaultPlatform,
): string | undefined {
  const directLink = album.links[preferredPlatform];
  if (directLink) {
    return directLink;
  }

  for (const platform of siteConfig.fallbackPlatforms) {
    const fallbackLink = album.links[platform];
    if (fallbackLink) {
      return fallbackLink;
    }
  }

  return Object.values(album.links).find(Boolean);
}
