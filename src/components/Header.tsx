import { siteConfig } from '../config/site';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface HeaderProps {
  albumCount: number | null;
  theme: Theme;
  onToggleTheme: () => void;
  isAddOpen: boolean;
  onToggleAdd: () => void;
  isReordering: boolean;
  isSavingOrder: boolean;
  onToggleReorder: () => void;
  canEdit: boolean;
}

export function Header({
  albumCount,
  theme,
  onToggleTheme,
  isAddOpen,
  onToggleAdd,
  isReordering,
  isSavingOrder,
  onToggleReorder,
  canEdit,
}: HeaderProps) {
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
        {canEdit && (
          <>
            <button
              type="button"
              className={`control-pill ${isAddOpen ? 'is-active' : ''}`}
              onClick={onToggleAdd}
              aria-expanded={isAddOpen}
              aria-controls="add-album-bar"
            >
              <span aria-hidden="true">+</span>
              <span>Add</span>
            </button>
            <button
              type="button"
              className={`control-pill ${isReordering ? 'is-active' : ''}`}
              onClick={onToggleReorder}
              aria-pressed={isReordering}
              aria-label={isReordering ? 'Exit reorder mode' : 'Enter reorder mode'}
            >
              <svg
                className="control-grid-icon"
                width="9"
                height="9"
                viewBox="0 0 9 9"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="0" y="0" width="3.5" height="3.5" rx="0.6" />
                <rect x="5.5" y="0" width="3.5" height="3.5" rx="0.6" />
                <rect x="0" y="5.5" width="3.5" height="3.5" rx="0.6" />
                <rect x="5.5" y="5.5" width="3.5" height="3.5" rx="0.6" />
              </svg>
              <span>{isReordering ? (isSavingOrder ? 'Saving' : 'Done') : 'Order'}</span>
            </button>
          </>
        )}
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
