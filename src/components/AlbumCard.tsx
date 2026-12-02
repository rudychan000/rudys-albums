import { useState } from 'react';
import type { Album } from '../types/album';
import { resolveAlbumLink } from '../utils/resolveAlbumLink';

interface AlbumCardProps {
  album: Album;
  isReordering?: boolean;
  isDragOverlay?: boolean;
}

export function AlbumCard({
  album,
  isReordering = false,
  isDragOverlay = false,
}: AlbumCardProps) {
  const [loaded, setLoaded] = useState(false);
  const href = resolveAlbumLink(album);
  const label = album.artist ? `${album.title} — ${album.artist}` : album.title;

  const className = [
    'album-card',
    loaded ? '' : 'is-loading',
    isReordering ? 'is-reorderable' : '',
    isDragOverlay ? 'is-drag-overlay' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const img = (
    <img
      src={album.cover}
      alt={label}
      className={`album-cover ${loaded ? 'is-loaded' : ''}`}
      loading={isDragOverlay ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
    />
  );

  if (isReordering || isDragOverlay || !href) {
    return (
      <div className={className} aria-label={isReordering ? `Drag to reorder ${label}` : label}>
        {img}
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      aria-label={`Play ${label} on Spotify`}
    >
      {img}
    </a>
  );
}
