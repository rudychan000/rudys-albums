import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Album } from '../types/album';
import { AlbumCard } from './AlbumCard';

interface SortableAlbumItemProps {
  album: Album;
  isReordering: boolean;
}

export function SortableAlbumItem({ album, isReordering }: SortableAlbumItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: album.id,
    disabled: !isReordering,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: isReordering ? 'none' : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`album-grid-item ${isDragging ? 'is-dragging-origin' : ''}`}
      {...(isReordering ? attributes : {})}
      {...(isReordering ? listeners : {})}
      role="listitem"
    >
      <AlbumCard album={album} isReordering={isReordering} />
    </div>
  );
}
