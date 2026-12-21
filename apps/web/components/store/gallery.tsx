import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, Maximize2, Play, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { SiteImage } from '@/components/ui/site-image';
import { cairo } from '@/lib/fonts';
import type { GalleryItem } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from './gallery.module.css';

const batchSize = 6;

export function Gallery({ items, labels }: { items: GalleryItem[]; labels: { galleryTitle: string; galleryMore: string } }) {
  const [limit, setLimit] = useState(batchSize);
  const [index, setIndex] = useState<number | null>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const current = index === null ? null : items[index];

  function move(step: number) {
    setIndex((position) => (position === null ? null : (position + step + items.length) % items.length));
  }

  return (
    <section id="gallery" className={styles.gallery} aria-labelledby="gallery-title">
      <h2 id="gallery-title" className={ui.title}>
        {labels.galleryTitle}
      </h2>
      <div className={styles.grid}>
        {items.slice(0, limit).map((item, position) => {
          const video = item.kind === 'VIDEO';
          return (
            <button
              key={item.url}
              type="button"
              className={styles.tile}
              aria-haspopup="dialog"
              aria-label={`${video ? 'تشغيل الفيديو' : 'تكبير الصورة'} ${item.alt || position + 1}`}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setIndex(position);
              }}
            >
              {video ? (
                <video src={item.url} preload="metadata" muted playsInline aria-hidden="true" />
              ) : (
                <SiteImage src={item.url} alt={item.alt} width={1000} height={750} />
              )}
              <span>{video ? <Play size={20} fill="currentColor" /> : <Maximize2 size={19} />}</span>
            </button>
          );
        })}
      </div>
      {items.length > limit && (
        <button type="button" className={ui.secondary} onClick={() => setLimit(limit + batchSize)}>
          {labels.galleryMore}
        </button>
      )}
      <Dialog.Root
        open={Boolean(current)}
        onOpenChange={(open) => {
          if (!open) setIndex(null);
        }}
      >
        {current && index !== null && (
          <Dialog.Portal>
            <Dialog.Overlay className={styles.overlay} />
            <Dialog.Content
              className={`${styles.viewer} ${cairo.className}`}
              dir="rtl"
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                opener.current?.focus({ preventScroll: true });
              }}
              onKeyDown={(event) => {
                if (event.target instanceof HTMLVideoElement || items.length < 2) return;
                if (event.key === 'ArrowLeft') move(1);
                if (event.key === 'ArrowRight') move(-1);
              }}
            >
              <Dialog.Title className="sr-only">{labels.galleryTitle}</Dialog.Title>
              <Dialog.Close aria-label="إغلاق" className={styles.close}>
                <X />
              </Dialog.Close>
              <div className={styles.frame} key={current.url}>
                {current.kind === 'VIDEO' ? (
                  <video src={current.url} controls playsInline autoPlay aria-label={current.alt || 'فيديو الجالري'} />
                ) : (
                  <SiteImage src={current.url} alt={current.alt || `صورة ${index + 1}`} width={1800} height={1200} />
                )}
              </div>
              {items.length > 1 && (
                <div className={styles.controls}>
                  <button type="button" aria-label="السابق" onClick={() => move(-1)}>
                    <ArrowRight />
                  </button>
                  <span aria-live="polite" dir="ltr">
                    {index + 1} / {items.length}
                  </span>
                  <button type="button" aria-label="التالي" onClick={() => move(1)}>
                    <ArrowLeft />
                  </button>
                </div>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </section>
  );
}
