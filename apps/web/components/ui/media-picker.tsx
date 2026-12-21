'use client';

import { ReactNode, useEffect, useRef, useState } from 'react';
import { ImagePlus, Pencil, RotateCcw, UploadCloud, Video } from 'lucide-react';
import { adminFetch } from '@/lib/admin';
import styles from '@/styles/admin.module.css';
import { Button } from './button';
import { Dialog } from './dialog';
import { Input } from './field';
import { SiteImage } from './site-image';

type Asset = { id: string; url: string; mimeType: string; originalName: string; kind: string };

export function MediaPicker({
  id,
  label,
  value,
  onChange,
  accept = 'image',
  hint,
  overlay,
  contain = false,
  resetLabel = 'إزالة',
  allowReset = Boolean(value),
}: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  accept?: 'image' | 'video';
  hint?: string;
  overlay?: ReactNode;
  contain?: boolean;
  resetLabel?: string;
  allowReset?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Asset[] | null>(null);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [libraryError, setLibraryError] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const video = accept === 'video';
  const kind = video ? 'VIDEO' : 'IMAGE';
  const types = video ? 'video/webm,video/mp4' : 'image/jpeg,image/png,image/webp';
  const limit = video ? 40 : 8;

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    adminFetch('/api/v1/admin/media', { signal: controller.signal })
      .then((assets: Asset[]) => setItems(assets.filter((item) => item.kind === kind)))
      .catch(() => {
        if (!controller.signal.aborted) setLibraryError(true);
      });
    return () => controller.abort();
  }, [open, kind]);

  function choose(url: string) {
    onChange(url);
    setOpen(false);
  }

  async function upload(file?: File) {
    if (!file || busy) return;
    if (!types.split(',').includes(file.type) || file.size > limit * 1024 * 1024) {
      setError('راجع نوع الملف وحجمه قبل الرفع.');
      return;
    }
    const body = new FormData();
    body.append('file', file);
    setBusy(true);
    setError('');
    try {
      const asset: Asset = await adminFetch('/api/v1/admin/media', { method: 'POST', body });
      if (asset.kind !== kind) throw new Error('نوع الملف غير مناسب.');
      choose(asset.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر رفع الملف.');
    } finally {
      setBusy(false);
    }
  }

  function applyLink() {
    const url = link.trim();
    try {
      if (!/^https:\/\/[^\s<>"']+$/.test(url) || url.length > 1200 || !new URL(url).hostname) throw new Error();
    } catch {
      setError('اكتب رابط HTTPS مباشر وصحيح.');
      return;
    }
    choose(url);
  }

  const reset = allowReset && (
    <button type="button" onClick={() => choose('')} aria-label={`${resetLabel} · ${label}`}>
      <RotateCcw size={14} /> {resetLabel}
    </button>
  );
  return (
    <div className={hint ? styles.picker : styles.compact}>
      <button
        id={id}
        type="button"
        className={styles.preview}
        data-fit={contain || !hint ? 'contain' : 'cover'}
        aria-label={`تعديل ${label}`}
        aria-haspopup="dialog"
        onClick={() => {
          setLink(value.startsWith('https://') ? value : '');
          setError('');
          setLibraryError(false);
          setItems(null);
          setOpen(true);
        }}
      >
        {value ? (
          video ? (
            <video src={value} muted preload="metadata" />
          ) : (
            <SiteImage src={value} alt={label} width={640} height={360} sizes="(max-width: 600px) 90vw, 32vw" />
          )
        ) : video ? (
          <Video size={28} />
        ) : (
          <ImagePlus size={28} />
        )}
        {overlay}
        <span className={styles.editBadge}>
          <Pencil size={13} />
          {value ? 'تغيير' : 'اختيار ملف'}
        </span>
      </button>
      {hint ? (
        <div className={styles.caption}>
          <div>
            <strong className="block">{label}</strong>
            <small>{hint}</small>
          </div>
          {reset}
        </div>
      ) : (
        reset
      )}
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!busy) setOpen(next);
        }}
        title={label}
        description="اختار ملف من المكتبة أو ارفع ملف جديد. التغيير هيظهر على الموقع بعد النشر."
      >
        <fieldset disabled={busy} className="grid min-w-0 grid-cols-1 gap-3">
          <input
            hidden
            type="file"
            ref={fileInput}
            accept={types}
            onChange={(event) => {
              void upload(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
          <button
            className={styles.upload}
            type="button"
            onClick={() => fileInput.current?.click()}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void upload(event.dataTransfer.files[0]);
            }}
          >
            <UploadCloud size={24} />
            <span role="status">{busy ? 'جاري الرفع…' : 'ارفع ملف أو اسحبه هنا'}</span>
            <small dir="ltr">
              {video ? 'MP4 · WebM' : 'JPG · PNG · WebP'} · {limit} MB
            </small>
          </button>
          <div className="flex gap-2">
            <Input
              className="min-w-0 flex-1"
              aria-label="رابط مباشر"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://"
              dir="ltr"
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyLink();
                }
              }}
            />
            <Button type="button" disabled={!link.trim()} onClick={applyLink}>
              استخدام الرابط
            </Button>
          </div>
          {error && (
            <p role="alert" className="text-sm font-bold text-[#7a2e24]">
              {error}
            </p>
          )}
          <strong>مكتبة الوسائط</strong>
          {libraryError ? (
            <p role="alert">تعذّر تحميل المكتبة.</p>
          ) : !items ? (
            <p>جاري التحميل…</p>
          ) : !items.length ? (
            <p className="text-sm text-muted">لسه مفيش ملفات من النوع ده.</p>
          ) : (
            <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.asset}
                  onClick={() => choose(item.url)}
                  aria-pressed={value === item.url}
                >
                  {video ? (
                    <video src={item.url} preload="metadata" />
                  ) : (
                    <SiteImage src={item.url} alt="" width={180} height={96} />
                  )}
                  <span className="mt-1 block truncate text-xs">{item.originalName}</span>
                </button>
              ))}
            </div>
          )}
        </fieldset>
      </Dialog>
    </div>
  );
}
