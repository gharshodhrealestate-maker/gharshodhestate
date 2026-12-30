import { useState } from 'react';
import { Home } from 'lucide-react';

interface PropertyImageProps {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export function PropertyImage({ src, alt, className = '', priority = false }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#123526] via-[#1B4A35] to-[#0C261B] text-[#FAF7F0] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Home className="h-8 w-8 text-[#B88A3B] opacity-85" strokeWidth={1.5} />
        <span className="mt-2 px-4 text-center text-xs font-medium tracking-wide text-[#FAF7F0]/80">
          Ghar Shodh
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
