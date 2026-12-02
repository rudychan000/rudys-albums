import { siteConfig } from '../config/site';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface HeaderProps {
  albumCount: number | null;
  theme: Theme;
  onToggleTheme: () => void;
}

export function Header({ albumCount, theme, onToggleTheme }: HeaderProps) {
  const formattedCount = albumCount === null ? '--' : String(albumCount).padStart(2, '0');

  return (
    <header className="site-header">
      <h1 className="site-title">{siteConfig.title}</h1>
      <div className="header-controls">
        <span
          className="album-count"
          aria-label={albumCount === null ? 'Loading albums' : `${albumCount} albums`}
        >
          {formattedCount}
        </span>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
