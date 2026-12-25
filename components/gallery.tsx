"use client";

import { useState, type KeyboardEvent } from "react";
import { ProductImage } from "./product-image";

interface GalleryProps {
  images: string[];
  altBase: string;
}

export function Gallery({ images, altBase }: GalleryProps) {
  const [index, setIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  if (images.length === 0) {
    return <div className="gallery__main" aria-label="No photos for this piece yet" />;
  }

  const safeIndex = Math.min(index, images.length - 1);
  const previous = () => setIndex((current) => (current - 1 + images.length) % images.length);
  const next = () => setIndex((current) => (current + 1) % images.length);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      next();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      previous();
    } else if (event.key === "Escape") {
      setZoomed(false);
    }
  }

  return (
    <div className="gallery" onKeyDown={onKeyDown} tabIndex={0}>
      <div className="gallery__main">
        <button
          type="button"
          className="gallery__preview"
          onClick={() => setZoomed(true)}
          aria-label={`Zoom photo ${safeIndex + 1} of ${images.length}`}
        >
          <ProductImage
            key={images[safeIndex]}
            base={images[safeIndex]}
            alt={`${altBase}, photo ${safeIndex + 1} of ${images.length}`}
            sizes="(min-width: 980px) 56vw, 100vw"
            widths={[480, 960]}
            priority
            hideOnError
          />
        </button>
        {images.length > 1 ? (
          <>
            <button type="button" className="gallery__nav gallery__nav--previous" onClick={previous} aria-label="Previous photo">
              ←
            </button>
            <button type="button" className="gallery__nav gallery__nav--next" onClick={next} aria-label="Next photo">
              →
            </button>
          </>
        ) : null}
      </div>
      {images.length > 1 ? (
        <div className="gallery__thumbs" role="group" aria-label="Product photos">
          {images.map((base, i) => (
            <button
              key={base}
              type="button"
              className="gallery__thumb"
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-current={i === safeIndex ? "true" : undefined}
              onClick={() => setIndex(i)}
            >
              <ProductImage base={base} alt="" sizes="110px" widths={[480]} hideOnError />
            </button>
          ))}
        </div>
      ) : null}
      {zoomed ? (
        <div className="gallery__lightbox" role="dialog" aria-modal="true" aria-label={`Zoomed view of ${altBase}`}>
          <button type="button" className="gallery__lightbox-close" onClick={() => setZoomed(false)} aria-label="Close zoomed view">
            ×
          </button>
          {images.length > 1 ? (
            <button type="button" className="gallery__lightbox-nav gallery__lightbox-nav--previous" onClick={previous} aria-label="Previous photo">
              ←
            </button>
          ) : null}
          <ProductImage
            key={images[safeIndex]}
            base={images[safeIndex]}
            alt={`${altBase}, photo ${safeIndex + 1} of ${images.length}`}
            sizes="100vw"
            widths={[480, 960]}
            priority
            hideOnError
          />
          {images.length > 1 ? (
            <button type="button" className="gallery__lightbox-nav gallery__lightbox-nav--next" onClick={next} aria-label="Next photo">
              →
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
