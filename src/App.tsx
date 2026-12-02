import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { AddAlbumBar } from './components/AddAlbumBar';
import { AlbumGrid } from './components/AlbumGrid';
import type { Theme } from './components/ThemeToggle';
import type { Album } from './types/album';
import { siteConfig } from './config/site';

const THEME_STORAGE_KEY = 'rudys-theme';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') {
      return attr;
    }
  }
  return 'light';
}

export function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isReordering, setIsReordering] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAlbums() {
      try {
        const res = await fetch('/api/albums', { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Failed to load albums (${res.status})`);
        }
        const data = (await res.json()) as { albums?: Album[] };
        setAlbums(Array.isArray(data.albums) ? data.albums : []);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError('Unable to load albums right now.');
      }
    }

    loadAlbums();
    return () => controller.abort();
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const handleReorder = async (nextAlbums: Album[]) => {
    const previousAlbums = albums;
    setAlbums(nextAlbums);
    setIsSavingOrder(true);
    setSaveMessage('Saving');

    try {
      const res = await fetch('/api/albums/order', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ids: nextAlbums.map((a) => a.id) }),
      });
      if (!res.ok) {
        throw new Error(`Save failed (${res.status})`);
      }
      setSaveMessage('Saved');
    } catch {
      if (previousAlbums) {
        setAlbums(previousAlbums);
      }
      setSaveMessage('Save failed');
    } finally {
      setIsSavingOrder(false);
    }
  };

  const toggleReorder = () => {
    setIsReordering((prev) => {
      if (prev) {
        setSaveMessage(null);
      } else {
        setIsAddOpen(false);
      }
      return !prev;
    });
  };

  const toggleAdd = () => {
    setIsAddOpen((prev) => {
      if (!prev) {
        setIsReordering(false);
        setSaveMessage(null);
      }
      return !prev;
    });
  };

  const handleAlbumAdded = (album: Album) => {
    setAlbums((prev) => (prev ? [album, ...prev] : [album]));
  };

  return (
    <div className="page-shell">
      <Header
        albumCount={albums ? albums.length : null}
        theme={theme}
        onToggleTheme={toggleTheme}
        isAddOpen={isAddOpen}
        onToggleAdd={toggleAdd}
        isReordering={isReordering}
        isSavingOrder={isSavingOrder}
        onToggleReorder={toggleReorder}
        canEdit={Boolean(albums !== null && !error)}
      />
      {isAddOpen && (
        <AddAlbumBar onAdded={handleAlbumAdded} onClose={() => setIsAddOpen(false)} />
      )}
      <AlbumGrid
        albums={albums ?? []}
        loading={albums === null && !error}
        error={error}
        isReordering={isReordering}
        onReorder={handleReorder}
      />
      {isReordering && (
        <div className="reorder-floating-bar" role="status" aria-live="polite">
          <span>{saveMessage ?? 'Drag covers to reorder'}</span>
          <button type="button" className="control-pill is-active" onClick={toggleReorder}>
            Done
          </button>
        </div>
      )}
      <footer className="site-footer">
        <span>{siteConfig.title} Archive</span>
      </footer>
    </div>
  );
}

export default App;
