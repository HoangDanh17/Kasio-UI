'use client';

import { useEffect, useState, type MouseEvent } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { assetUrl } from '@/api/client';
import { cn } from '@/lib/utils';

type Props = {
  images: string[];
  open: boolean;
  index?: number;
  title?: string;
  onOpenChange: (open: boolean) => void;
};

/** Xem ảnh ngay trong ứng dụng, có chuyển ảnh bằng nút hoặc bàn phím. */
export function ImageLightbox({ images, open, index = 0, title, onOpenChange }: Props) {
  const [current, setCurrent] = useState(index);
  const total = images.length;

  useEffect(() => {
    setCurrent(Math.min(Math.max(index, 0), Math.max(total - 1, 0)));
  }, [index, total]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onOpenChange(false);
      if (event.key === 'ArrowLeft') setCurrent((value) => (value - 1 + total) % Math.max(total, 1));
      if (event.key === 'ArrowRight') setCurrent((value) => (value + 1) % Math.max(total, 1));
    };

    document.addEventListener('keydown', onKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, onOpenChange, total]);

  if (!open || total === 0) return null;

  const image = images[current];
  const closeOnBackdropClick = (event: MouseEvent<HTMLElement>) => {
    if (event.target === event.currentTarget) onOpenChange(false);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex flex-col bg-black/82 p-3 text-white backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title ? `Ảnh: ${title}` : 'Xem ảnh'}
      onClick={closeOnBackdropClick}
    >
      <div className="flex items-center justify-between gap-3 text-white" onClick={closeOnBackdropClick}>
        <p className="min-w-0 truncate text-[13px] font-medium">{title}</p>
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20"
          aria-label="Đóng"
        >
          <X className="size-4" />
        </button>
      </div>

      <div
        className="relative flex min-h-0 flex-1 items-center justify-center py-3"
        onClick={closeOnBackdropClick}
      >
        {total > 1 ? (
          <button
            type="button"
            onClick={() => setCurrent((value) => (value - 1 + total) % total)}
            className="absolute left-0 z-10 inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white transition-colors hover:bg-black/55 sm:left-2"
            aria-label="Ảnh trước"
          >
            <ChevronLeft className="size-5" />
          </button>
        ) : null}

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={assetUrl(image)}
          alt={title ?? `Ảnh ${current + 1}`}
          className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
        />

        {total > 1 ? (
          <button
            type="button"
            onClick={() => setCurrent((value) => (value + 1) % total)}
            className="absolute right-0 z-10 inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-black/35 text-white transition-colors hover:bg-black/55 sm:right-2"
            aria-label="Ảnh sau"
          >
            <ChevronRight className="size-5" />
          </button>
        ) : null}
      </div>

      {total > 1 ? (
        <div className="flex justify-center gap-1.5 overflow-x-auto pb-1" onClick={closeOnBackdropClick}>
          {images.map((photo, photoIndex) => (
            <button
              key={`${photo}-${photoIndex}`}
              type="button"
              onClick={() => setCurrent(photoIndex)}
              className={cn(
                'h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-md border-2 transition-opacity',
                photoIndex === current
                  ? 'border-white opacity-100'
                  : 'border-transparent opacity-55 hover:opacity-80',
              )}
              aria-label={`Xem ảnh ${photoIndex + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={assetUrl(photo)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
