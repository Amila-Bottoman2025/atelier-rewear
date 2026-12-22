"use client";

import { useState, type KeyboardEvent } from "react";
import { ProductImage } from "./product-image";

interface GalleryProps {
  images: string[];
  altBase: string;
}

export function Gallery({ images, altBase }: GalleryProps) {
  const [index, setIndex] = useState(0);
  if (images.length === 0) {
    return <div className="gallery__main" aria-label="No photos for this piece yet" />;
  }
  const safeIndex = Math.min(index, images.length - 1);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      setIndex((current) => (current + 1) % images.length);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      setIndex((current) => (current - 1 + images.length) % images.length);
    }
  }

  return (
    <div className="gallery">
      <div className="gallery__main">
        <ProductImage
          key={images[safeIndex]}
          base={images[safeIndex]}
          alt={`${altBase}, photo ${safeIndex + 1} of ${images.length}`}
          sizes="(min-width: 980px) 56vw, 100vw"
          widths={[480, 960, 1440]}
          priority
        />
      </div>
      {images.length > 1 ? (
        <div className="gallery__thumbs" role="group" aria-label="Product photos" onKeyDown={onKeyDown}>
          {images.map((base, i) => (
            <button
              key={base}
              type="button"
              className="gallery__thumb"
              aria-label={`Show photo ${i + 1} of ${images.length}`}
              aria-current={i === safeIndex ? "true" : undefined}
              onClick={() => setIndex(i)}
            >
              <ProductImage base={base} alt="" sizes="110px" widths={[480]} />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
