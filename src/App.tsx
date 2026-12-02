import { useEffect, useState } from 'react';
import { Header } from './components/Header';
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

  return (
    <div className="page-shell">
      <Header
        albumCount={albums ? albums.length : null}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <AlbumGrid albums={albums ?? []} loading={albums === null && !error} error={error} />
      <footer className="site-footer">
        <span>{siteConfig.title} Archive</span>
      </footer>
    </div>
  );
}

export default App;
