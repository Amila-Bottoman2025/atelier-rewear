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
}

/**
 * Responsive picture element for locally optimised archive photography.
 * AVIF is offered at 960w, WebP at 480/960/1440w.
 */
export function ProductImage({
  base,
  alt,
  sizes,
  widths = [480, 960, 1440],
  priority = false,
  className,
  width = 1200,
  height = 1600,
}: ProductImageProps) {
  const webpSrcSet = widths.map((w) => `${base}-${w}.webp ${w}w`).join(", ");
  const fallback = `${base}-${Math.min(960, Math.max(...widths))}.webp`;
  return (
    <picture>
      <source type="image/avif" srcSet={`${base}-avif.avif 960w`} sizes={sizes} />
      <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
      <img
        src={fallback}
        srcSet={webpSrcSet}
        sizes={sizes}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        fetchPriority={priority ? "high" : "auto"}
      />
    </picture>
  );
}
