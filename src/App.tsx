import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { AlbumGrid } from './components/AlbumGrid';
import type { Theme } from './components/ThemeToggle';
import { albums } from './data/albums';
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

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted browsing contexts
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <div className="page-shell">
      <Header albumCount={albums.length} theme={theme} onToggleTheme={toggleTheme} />
      <AlbumGrid albums={albums} />
      <footer className="site-footer">
        <span>{siteConfig.title} Archive</span>
      </footer>
    </div>
  );
}

export default App;
