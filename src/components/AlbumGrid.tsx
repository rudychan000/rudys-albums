import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import type { Album } from '../types/album';
import { AlbumCard } from './AlbumCard';
import { SortableAlbumItem } from './SortableAlbumItem';

interface AlbumGridProps {
  albums: Album[];
  loading?: boolean;
  error?: string | null;
  isReordering?: boolean;
  onReorder?: (nextAlbums: Album[]) => void;
}

const SKELETON_COUNT = 15;

export function AlbumGrid({
  albums,
  loading = false,
  error = null,
  isReordering = false,
  onReorder,
}: AlbumGridProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 140, tolerance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  if (error) {
    return (
      <main className="gallery-main">
        <p className="gallery-status" role="status">
          {error}
        </p>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="gallery-main">
        <div className="album-grid" role="list" aria-label="Favorite album covers">
          {Array.from({ length: SKELETON_COUNT }, (_, idx) => (
            <div key={idx} role="listitem">
              <div className="album-card is-loading" aria-hidden="true" />
            </div>
          ))}
        </div>
      </main>
    );
  }

  const activeAlbum = activeId ? albums.find((a) => a.id === activeId) ?? null : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over || active.id === over.id || !onReorder) {
      return;
    }

    const oldIndex = albums.findIndex((item) => item.id === active.id);
    const newIndex = albums.findIndex((item) => item.id === over.id);

    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(arrayMove(albums, oldIndex, newIndex));
    }
  };

  return (
    <main className={`gallery-main ${isReordering ? 'is-reordering' : ''}`}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <SortableContext items={albums.map((a) => a.id)} strategy={rectSortingStrategy}>
          <div className="album-grid" role="list" aria-label="Favorite album covers">
            {albums.map((album) => (
              <SortableAlbumItem key={album.id} album={album} isReordering={isReordering} />
            ))}
          </div>
        </SortableContext>

        <DragOverlay adjustScale={false}>
          {activeAlbum ? <AlbumCard album={activeAlbum} isDragOverlay /> : null}
        </DragOverlay>
      </DndContext>
    </main>
  );
}
