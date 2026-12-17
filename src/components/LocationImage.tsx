import React, { useState } from 'react';
import { Building2 } from 'lucide-react';

interface Props {
  src?: string;
  alt: string;
  className?: string;
}

export const LocationImage: React.FC<Props> = ({ src, alt, className = 'w-full h-40 object-cover' }) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-[#0F3D8A]/10 via-teal-500/10 to-slate-100 flex flex-col items-center justify-center text-[#0F3D8A]`}
      >
        <Building2 className="w-8 h-8 opacity-75" />
        <span className="text-xs font-medium mt-1.5 text-slate-600 px-3 text-center truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
