import React, { useState } from 'react';
import { Package } from 'lucide-react';
import { STUDIO_VISUALS } from '../utils/productVisuals';

interface ProductVisualProps {
  src?: string | null;
  imageUrl?: string | null;
  alt?: string;
  title?: string;
  category?: string;
  className?: string;
}

export const ProductVisual: React.FC<ProductVisualProps> = ({
  src,
  imageUrl,
  alt,
  title,
  category,
  className = 'w-full h-full object-cover',
}) => {
  const effectiveSrc = src || imageUrl;
  const effectiveAlt = alt || title || 'Product';
  const [hasError, setHasError] = useState(false);

  const fallbackByCategory = () => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('saree') || cat.includes('ethnic')) return STUDIO_VISUALS.jamdaniSaree;
    if (cat.includes('leather') || cat.includes('bag')) return STUDIO_VISUALS.leatherMessengerBag;
    if (cat.includes('electr') || cat.includes('audio')) return STUDIO_VISUALS.wirelessHeadphones;
    if (cat.includes('watch') || cat.includes('access')) return STUDIO_VISUALS.smartChronographWatch;
    if (cat.includes('home') || cat.includes('ceramic')) return STUDIO_VISUALS.ceramicTeaSet;
    if (cat.includes('skin') || cat.includes('beauty')) return STUDIO_VISUALS.amberSkincareSerum;
    return STUDIO_VISUALS.panjabiRoyalNavy;
  };

  const resolvedSrc = !effectiveSrc || hasError ? fallbackByCategory() : effectiveSrc;

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-100 flex items-center justify-center">
      {resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={effectiveAlt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className={className}
        />
      ) : (
        <div className="flex flex-col items-center justify-center p-6 text-slate-400">
          <Package className="w-8 h-8 mb-2 stroke-[1.5]" />
          <span className="text-xs font-medium text-center line-clamp-1">{effectiveAlt}</span>
        </div>
      )}
    </div>
  );
};
