import { ExternalLink, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { openLink } from '../../lib/native';
import { youtubeThumb } from '../../lib/tmdb';
import type { Video } from '../../lib/tmdb-types';
import { formatYear } from '../../lib/format';
import { Sheet } from '../ui/Sheet';

interface TrailerSheetProps {
  open: boolean;
  onClose: () => void;
  videos: Video[];
  title: string;
  startKey?: string;
}

export function TrailerSheet({ open, onClose, videos, title, startKey }: TrailerSheetProps) {
  const [activeKey, setActiveKey] = useState(startKey ?? videos[0]?.key ?? '');

  useEffect(() => {
    if (open) setActiveKey(startKey ?? videos[0]?.key ?? '');
  }, [open, videos, startKey]);

  const active = videos.find((video) => video.key === activeKey) ?? videos[0];

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={active ? active.name : 'Trailer'}
      subtitle={active ? `${active.type} · ${formatYear(active.published_at)}` : title}
      variant="wide"
      footer={
        active ? (
          <button
            type="button"
            className="btn btn--glass btn--block"
            onClick={() => openLink(`https://www.youtube.com/watch?v=${active.key}`)}
            data-ripple
          >
            <ExternalLink size={15} /> Open on YouTube
          </button>
        ) : undefined
      }
    >
      {active ? (
        <div className="trailer-wrap">
          <iframe
            key={active.key}
            className="trailer-frame"
            src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&modestbranding=1&playsinline=1&color=white`}
            title={active.name}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="trailer-empty">
          <Play size={26} />
          <p>No trailer has been published for this film yet.</p>
        </div>
      )}

      {videos.length > 1 && (
        <div className="trailer-list">
          <h4>More videos</h4>
          <div className="trailer-list__grid">
            {videos.map((video) => (
              <button
                key={video.id}
                type="button"
                className="trailer-thumb"
                data-active={video.key === active?.key}
                onClick={() => setActiveKey(video.key)}
                data-ripple
              >
                <span className="trailer-thumb__image">
                  <img src={youtubeThumb(video.key)} alt="" loading="lazy" />
                  <span className="trailer-thumb__play">
                    <Play size={13} fill="currentColor" strokeWidth={0} />
                  </span>
                </span>
                <span className="trailer-thumb__meta">
                  <strong>{video.name}</strong>
                  <small>
                    {video.type} · {formatYear(video.published_at)}
                  </small>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Sheet>
  );
}
