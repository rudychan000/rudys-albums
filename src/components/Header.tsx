import { siteConfig } from '../config/site';
import { ThemeToggle, type Theme } from './ThemeToggle';

interface HeaderProps {
  albumCount: number | null;
  theme: Theme;
  onToggleTheme: () => void;
  isUnlocked: boolean;
  isUnlockOpen: boolean;
  onToggleUnlock: () => void;
  onLock: () => void;
  isAddOpen: boolean;
  onToggleAdd: () => void;
  isReordering: boolean;
  isSavingOrder: boolean;
  onToggleReorder: () => void;
  canShowAuth: boolean;
}

export function Header({
  albumCount,
  theme,
  onToggleTheme,
  isUnlocked,
  isUnlockOpen,
  onToggleUnlock,
  onLock,
  isAddOpen,
  onToggleAdd,
  isReordering,
  isSavingOrder,
  onToggleReorder,
  canShowAuth,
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

        {canShowAuth && isUnlocked && (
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

        {canShowAuth && (
          <button
            type="button"
            className={`control-pill control-key ${isUnlockOpen ? 'is-active' : ''}`}
            onClick={isUnlocked ? onLock : onToggleUnlock}
            aria-expanded={!isUnlocked ? isUnlockOpen : undefined}
            aria-controls={!isUnlocked ? 'unlock-bar' : undefined}
            aria-label={isUnlocked ? 'Lock editing' : 'Unlock editing'}
            title={isUnlocked ? 'Lock editing' : 'Unlock editing'}
          >
            <svg
              width="11"
              height="11"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="5.5" cy="8" r="3" />
              <path d="M8.5 8H14.5" />
              <path d="M12.5 8V10.5" />
              <path d="M14.5 8V10" />
            </svg>
          </button>
        )}

        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}
