import React, { useState } from 'react';
import CategoryIcon from './CategoryIcon';

interface CategoryThumbProps {
  imageSrc: string;
  alt: string;
  categoryId?: string;
  iconBg?: string;
  fallbackIcon?: React.ReactNode;
  className?: string;
  imgClassName?: string;
  iconClassName?: string;
  eager?: boolean;
}

export const CategoryThumb: React.FC<CategoryThumbProps> = ({
  imageSrc,
  alt,
  categoryId,
  iconBg = 'bg-brand-navy text-white',
  fallbackIcon,
  className = 'w-full h-full',
  imgClassName = 'w-full h-full object-cover',
  iconClassName = 'h-6 w-6',
  eager = false,
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !imageSrc) {
    return (
      <div
        className={`flex items-center justify-center ${iconBg} ${className}`}
        aria-label={alt}
      >
        {fallbackIcon ?? (
          <CategoryIcon categoryId={categoryId} className={iconClassName} />
        )}
      </div>
    );
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      onError={() => setFailed(true)}
      className={imgClassName}
    />
  );
};

export default CategoryThumb;
