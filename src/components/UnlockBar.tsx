import { useEffect, useRef, useState, type FormEvent } from 'react';

interface UnlockBarProps {
  onUnlocked: (token: string) => void;
  onClose: () => void;
}

export function UnlockBar({ onUnlocked, onClose }: UnlockBarProps) {
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!passcode || submitting) return;

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || 'Incorrect passcode.');
        inputRef.current?.select();
        return;
      }

      onUnlocked(passcode);
    } catch {
      setError('Network error while verifying passcode.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="unlock-bar" className="add-album-bar" aria-label="Unlock editing">
      <form className="add-album-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="password"
          autoComplete="current-password"
          className="add-album-input"
          placeholder="Enter passcode to unlock editing"
          value={passcode}
          onChange={(e) => {
            setPasscode(e.target.value);
            if (error) setError(null);
          }}
          disabled={submitting}
          aria-label="Admin passcode"
        />
        <div className="add-album-actions">
          <button
            type="submit"
            className="control-pill is-active"
            disabled={submitting || !passcode}
          >
            {submitting ? 'Checking…' : 'Unlock'}
          </button>
          <button type="button" className="control-pill" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>
      </form>
      {error && (
        <p className="add-album-feedback is-error" role="status">
          {error}
        </p>
      )}
    </section>
  );
}
