'use client';

import { KeyboardEvent, TouchEvent, useRef, useState } from 'react';

export interface GalleryImage {
  imageUrl?: string;
  fullUrl?: string;
  thumbnailUrl?: string;
}

function fullSrc(img: GalleryImage) {
  return img.fullUrl || img.imageUrl || img.thumbnailUrl || '';
}

function thumbSrc(img: GalleryImage) {
  return img.thumbnailUrl || img.imageUrl || img.fullUrl || '';
}

// Photo gallery for a listing: arrows, keyboard, swipe and thumbnails.
export default function ListingGallery({ images, title }: { images: GalleryImage[]; title: string }) {
  const photos = images.filter((img) => fullSrc(img));
  const [index, setIndex] = useState(0);
  const touchX = useRef<number | null>(null);
  const count = photos.length;

  if (count === 0) {
    return (
      <div className="aspect-4/3 w-full rounded-xl bg-gray-100 flex items-center justify-center text-gray-400">
        No photos yet
      </div>
    );
  }

  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };

  const onTouchStart = (e: TouchEvent) => {
    touchX.current = e.touches[0]?.clientX ?? null;
  };

  const onTouchEnd = (e: TouchEvent) => {
    if (touchX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchX.current) - touchX.current;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchX.current = null;
  };

  return (
    <div>
      <div
        className="relative aspect-4/3 w-full overflow-hidden rounded-xl bg-gray-900 outline-hidden focus-visible:ring-2 focus-visible:ring-blue-600"
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label={`Photos of ${title}`}
        onKeyDown={onKey}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={index}
          src={fullSrc(photos[index])}
          alt={`${title}, photo ${index + 1} of ${count}`}
          fetchPriority={index === 0 ? 'high' : 'auto'}
          decoding="async"
          className="h-full w-full object-contain"
        />
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous photo"
              className="absolute left-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 text-gray-900 text-xl shadow-sm hover:bg-white"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next photo"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-white/90 text-gray-900 text-xl shadow-sm hover:bg-white"
            >
              ›
            </button>
            <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-xs font-medium text-white" aria-live="polite">
              {index + 1} / {count}
            </span>
          </>
        )}
      </div>

      {count > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1" aria-label="Choose a photo">
          {photos.map((img, i) => (
            <li key={i} className="shrink-0">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show photo ${i + 1}`}
                aria-current={i === index}
                className={`block h-16 w-20 overflow-hidden rounded-lg border-2 ${i === index ? 'border-blue-600' : 'border-transparent opacity-80 hover:opacity-100'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={thumbSrc(img)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
