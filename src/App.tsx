import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { UnlockBar } from './components/UnlockBar';
import { AddAlbumBar } from './components/AddAlbumBar';
import { AlbumGrid } from './components/AlbumGrid';
import type { Theme } from './components/ThemeToggle';
import type { Album } from './types/album';
import { siteConfig } from './config/site';

const THEME_STORAGE_KEY = 'rudys-theme';
const ADMIN_TOKEN_STORAGE_KEY = 'rudys-admin-token';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') {
      return attr;
    }
  }
  return 'light';
}

function getSavedToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isUnlockOpen, setIsUnlockOpen] = useState(false);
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

    async function verifySavedToken() {
      const saved = getSavedToken();
      if (!saved) return;
      try {
        const res = await fetch('/api/auth/verify', {
          method: 'POST',
          headers: { authorization: `Bearer ${saved}` },
          signal: controller.signal,
        });
        if (res.ok) {
          setAdminToken(saved);
        } else {
          localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
        }
      } catch {
        // Ignore network errors on background verify
      }
    }

    loadAlbums();
    verifySavedToken();
    return () => controller.abort();
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const lockEditing = () => {
    setAdminToken(null);
    setIsAddOpen(false);
    setIsReordering(false);
    setSaveMessage(null);
    try {
      localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleUnlocked = (token: string) => {
    setAdminToken(token);
    setIsUnlockOpen(false);
    try {
      localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    } catch {
      // Ignore storage errors
    }
  };

  const handleReorder = async (nextAlbums: Album[]) => {
    if (!adminToken) return;
    const previousAlbums = albums;
    setAlbums(nextAlbums);
    setIsSavingOrder(true);
    setSaveMessage('Saving');

    try {
      const res = await fetch('/api/albums/order', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ ids: nextAlbums.map((a) => a.id) }),
      });
      if (res.status === 401) {
        if (previousAlbums) setAlbums(previousAlbums);
        lockEditing();
        return;
      }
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
        isUnlocked={Boolean(adminToken)}
        isUnlockOpen={isUnlockOpen}
        onToggleUnlock={() => setIsUnlockOpen((prev) => !prev)}
        onLock={lockEditing}
        isAddOpen={isAddOpen}
        onToggleAdd={toggleAdd}
        isReordering={isReordering}
        isSavingOrder={isSavingOrder}
        onToggleReorder={toggleReorder}
        canShowAuth={Boolean(albums !== null && !error)}
      />
      {!adminToken && isUnlockOpen && (
        <UnlockBar onUnlocked={handleUnlocked} onClose={() => setIsUnlockOpen(false)} />
      )}
      {adminToken && isAddOpen && (
        <AddAlbumBar
          adminToken={adminToken}
          onAdded={handleAlbumAdded}
          onUnauthorized={lockEditing}
          onClose={() => setIsAddOpen(false)}
        />
      )}
      <AlbumGrid
        albums={albums ?? []}
        loading={albums === null && !error}
        error={error}
        isReordering={Boolean(adminToken && isReordering)}
        onReorder={handleReorder}
      />
      {adminToken && isReordering && (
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
