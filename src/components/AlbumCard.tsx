import { useState } from 'react';
import type { Album } from '../types/album';
import { resolveAlbumLink } from '../utils/resolveAlbumLink';

interface AlbumCardProps {
  album: Album;
}

export function AlbumCard({ album }: AlbumCardProps) {
  const [loaded, setLoaded] = useState(false);
  const href = resolveAlbumLink(album);
  const label = album.artist ? `${album.title} — ${album.artist}` : album.title;

  if (!href) {
    return (
      <div className={`album-card ${loaded ? '' : 'is-loading'}`} aria-label={label}>
        <img
          src={album.cover}
          alt={label}
          className={`album-cover ${loaded ? 'is-loaded' : ''}`}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
        />
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`album-card ${loaded ? '' : 'is-loading'}`}
      aria-label={`Play ${label} on Spotify`}
    >
      <img
        src={album.cover}
        alt={label}
        className={`album-cover ${loaded ? 'is-loaded' : ''}`}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </a>
  );
}
