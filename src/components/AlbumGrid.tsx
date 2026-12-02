import type { Album } from '../types/album';
import { AlbumCard } from './AlbumCard';

interface AlbumGridProps {
  albums: Album[];
}

export function AlbumGrid({ albums }: AlbumGridProps) {
  return (
    <main className="gallery-main">
      <div className="album-grid" role="list" aria-label="Favorite album covers">
        {albums.map((album) => (
          <div key={album.id} role="listitem">
            <AlbumCard album={album} />
          </div>
        ))}
      </div>
    </main>
  );
}
