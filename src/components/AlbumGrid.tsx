import type { Album } from '../types/album';
import { AlbumCard } from './AlbumCard';

interface AlbumGridProps {
  albums: Album[];
  loading?: boolean;
  error?: string | null;
}

const SKELETON_COUNT = 15;

export function AlbumGrid({ albums, loading = false, error = null }: AlbumGridProps) {
  if (error) {
    return (
      <main className="gallery-main">
        <p className="gallery-status" role="status">
          {error}
        </p>
      </main>
    );
  }

  return (
    <main className="gallery-main">
      <div className="album-grid" role="list" aria-label="Favorite album covers">
        {loading
          ? Array.from({ length: SKELETON_COUNT }, (_, idx) => (
              <div key={idx} role="listitem">
                <div className="album-card is-loading" aria-hidden="true" />
              </div>
            ))
          : albums.map((album) => (
              <div key={album.id} role="listitem">
                <AlbumCard album={album} />
              </div>
            ))}
      </div>
    </main>
  );
}
