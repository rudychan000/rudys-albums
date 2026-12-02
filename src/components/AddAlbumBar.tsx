import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { Album } from '../types/album';

interface AddAlbumBarProps {
  adminToken: string;
  onAdded: (album: Album) => void;
  onUnauthorized: () => void;
  onClose: () => void;
}

export function AddAlbumBar({
  adminToken,
  onAdded,
  onUnauthorized,
  onClose,
}: AddAlbumBarProps) {
  const [url, setUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(
    null,
  );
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
    const trimmed = url.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/albums', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ url: trimmed }),
      });

      if (res.status === 401) {
        onUnauthorized();
        return;
      }

      const data = (await res.json()) as { album?: Album; error?: string };

      if (!res.ok || !data.album) {
        setFeedback({
          kind: 'error',
          text: data.error || 'Could not add album.',
        });
        return;
      }

      onAdded(data.album);
      setUrl('');
      setFeedback({
        kind: 'success',
        text: `Added · ${data.album.title}`,
      });
      inputRef.current?.focus();
    } catch {
      setFeedback({
        kind: 'error',
        text: 'Network error while adding album.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="add-album-bar" className="add-album-bar" aria-label="Add album by Spotify link">
      <form className="add-album-form" onSubmit={handleSubmit}>
        <input
          ref={inputRef}
          type="text"
          inputMode="url"
          className="add-album-input"
          placeholder="Paste Spotify album link (https://open.spotify.com/album/...)"
          value={url}
          onChange={(e) => {
            setUrl(e.target.value);
            if (feedback) setFeedback(null);
          }}
          disabled={submitting}
          aria-label="Spotify album link"
        />
        <div className="add-album-actions">
          <button
            type="submit"
            className="control-pill is-active"
            disabled={submitting || !url.trim()}
          >
            {submitting ? 'Adding…' : 'Add'}
          </button>
          <button type="button" className="control-pill" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>
      </form>
      {feedback && (
        <p className={`add-album-feedback is-${feedback.kind}`} role="status">
          {feedback.text}
        </p>
      )}
    </section>
  );
}
