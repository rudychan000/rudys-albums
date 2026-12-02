export type Theme = 'light' | 'dark';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const nextLabel = theme === 'light' ? 'Midnight' : 'Alabaster';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={onToggle}
      aria-label={`Switch to ${nextLabel} theme`}
      title={`Switch to ${nextLabel} theme`}
    >
      <span className="theme-dot" aria-hidden="true" />
      <span>{theme === 'light' ? 'Paper' : 'Vinyl'}</span>
    </button>
  );
}
