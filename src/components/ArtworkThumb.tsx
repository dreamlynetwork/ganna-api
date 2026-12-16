import { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface ArtworkThumbProps {
  src?: string;
  alt: string;
  className?: string;
}

export function ArtworkThumb({ src, alt, className = 'w-10 h-10 rounded-md' }: ArtworkThumbProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0`}
        aria-label={alt}
      >
        <Disc3 className="w-4 h-4" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-cover bg-slate-100 border border-slate-200 shrink-0`}
      loading="lazy"
    />
  );
}
