"use client";

import { useState } from "react";

interface ProductImageProps {
  /** Base path without width or extension, e.g. /media/products/k9g0bqh9558/01 */
  base: string;
  alt: string;
  sizes: string;
  widths?: number[];
  priority?: boolean;
  className?: string;
  width?: number;
  height?: number;
  hideOnError?: boolean;
}

/**
 * Responsive picture element for locally optimised archive photography.
 * Uses verified 480w/960w WebP variants so incomplete AVIF or 1440w
 * variants cannot cause broken-image requests.
 */
export function ProductImage({
  base,
  alt,
  sizes,
  widths = [480, 960],
  priority = false,
  className,
  width = 1200,
  height = 1600,
  hideOnError = false,
}: ProductImageProps) {
  const [error, setError] = useState<{ base: string; attempt: number } | null>(null);
  const attempt = error?.base === base ? error.attempt : 0;
  const webpSrcSet = widths.map((w) => `${base}-${w}.webp ${w}w`).join(", ");
  const fallback = `${base}-${Math.min(960, Math.max(...widths))}.webp`;
  const smallFallback = `${base}-${Math.min(...widths)}.webp`;
  const hasSmallerVariant = Math.min(...widths) < Math.min(960, Math.max(...widths));
  return (
    <picture
      className={className}
      data-image-failed={hideOnError && attempt > (hasSmallerVariant ? 1 : 0) ? "true" : undefined}
    >
      {!(hideOnError && attempt > (hasSmallerVariant ? 1 : 0)) ? (
        <>
          {attempt === 0 ? <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} /> : null}
          <img
            src={attempt === 0 ? fallback : smallFallback}
            srcSet={attempt === 0 ? webpSrcSet : undefined}
            sizes={attempt === 0 ? sizes : undefined}
            alt={alt}
            width={width}
            height={height}
            className={className}
            loading={priority ? "eager" : "lazy"}
            decoding={priority ? "sync" : "async"}
            fetchPriority={priority ? "high" : "auto"}
            onError={() => {
              if (!hideOnError) return;
              setError({ base, attempt: attempt + 1 });
            }}
          />
        </>
      ) : null}
    </picture>
  );
}
