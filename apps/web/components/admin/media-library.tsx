import { useEffect, useRef, useState } from 'react';
import { Copy, Eye, EyeOff, LoaderCircle, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { SiteImage } from '@/components/ui/site-image';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import type { GalleryItem, SiteContent } from '@/lib/types';
import styles from './media-library.module.css';

type Asset = GalleryItem & { id: string; originalName: string; inGallery: boolean };
const endpoint = '/api/v1/admin/media';
const types = ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'];

export function MediaLibrary({ draft }: { draft: SiteContent }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<Asset[] | null>(null);
  const [inGallery, setInGallery] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Asset | null>(null);
  const [retry, setRetry] = useState(0);
  const used = new Set([
    draft.logo,
    draft.heroImage,
    draft.heroPoster,
    draft.heroVideo,
    ...Object.values(draft.copy),
    ...draft.products.flatMap(({ img, video }) => [img, video]),
    ...draft.blocks.flatMap(({ image, video }) => [image, video]),
  ]);

  useEffect(() => {
    const controller = new AbortController();
    adminFetch(endpoint, { signal: controller.signal })
      .then(setItems)
      .catch((err) => {
        if (!controller.signal.aborted) setError(err.message);
      });
    return () => controller.abort();
  }, [retry]);

  async function upload(file?: File) {
    if (!file || busy || !items) return;
    const limit = file.type.startsWith('video/') ? 40 : 8;
    if (!types.includes(file.type) || !file.size || file.size > limit * 1024 * 1024) {
      setError('راجع نوع الملف وحجمه قبل الرفع.');
      return;
    }
    const body = new FormData();
    body.append('file', file);
    body.append('inGallery', String(inGallery));
    setBusy('upload');
    setError('');
    try {
      const asset: Asset = await adminFetch(endpoint, { method: 'POST', body });
      setItems((current) => [asset, ...(current ?? [])]);
      toast.push(asset.inGallery ? 'تم الرفع والإضافة للجالري.' : 'تم الرفع للمكتبة.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر رفع الملف.');
    } finally {
      setBusy('');
    }
  }

  async function update(item: Asset, action: 'toggle' | 'delete') {
    if (busy) return;
    setBusy(item.id);
    setError('');
    try {
      if (action === 'delete') {
        await adminFetch(`${endpoint}/${item.id}`, { method: 'DELETE' });
        setItems((current) => current?.filter((asset) => asset.id !== item.id) ?? null);
        setPending(null);
        toast.push('اتحذف الملف من المكتبة.');
      } else {
        const result = await adminFetch(`${endpoint}/${item.id}/gallery`, {
          method: 'PATCH',
          body: JSON.stringify({ inGallery: !item.inGallery }),
        });
        setItems(
          (current) =>
            current?.map((asset) => (asset.id === item.id ? { ...asset, inGallery: result.inGallery } : asset)) ?? null,
        );
        toast.push(result.inGallery ? 'اتضاف للجالري.' : 'اتشال من الجالري ولسه موجود في المكتبة.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تحديث الوسائط.');
    } finally {
      setBusy('');
    }
  }

  return (
    <div className={styles.library}>
      <div className={styles.heading}>
        <h3>الصور والفيديوهات</h3>
        <p>تغييرات الوسائط بتظهر فورًا. زر «حفظ ونشر» لحفظ النصوص وباقي الأقسام.</p>
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept={types.join(',')}
        onChange={(event) => {
          void upload(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <div className={styles.upload}>
        <button
          type="button"
          disabled={!items || Boolean(busy)}
          onClick={() => input.current?.click()}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            void upload(event.dataTransfer.files[0]);
          }}
        >
          {busy === 'upload' ? <LoaderCircle className="animate-spin" /> : <UploadCloud />}
          <span>{busy === 'upload' ? 'جاري الرفع…' : 'ارفع صورة أو فيديو أو اسحبه هنا'}</span>
          <small dir="ltr">JPG · PNG · WebP (8 MB) / MP4 · WebM (40 MB)</small>
        </button>
        <label>
          <input type="checkbox" checked={inGallery} disabled={Boolean(busy)} onChange={(e) => setInGallery(e.target.checked)} />
          إضافة للجالري عند الرفع
        </label>
      </div>
      {error && !pending && (
        <p role="alert" className="text-[#7a2e24]">
          {error}
        </p>
      )}
      {!items &&
        (error ? (
          <Button
            type="button"
            onClick={() => {
              setError('');
              setRetry(retry + 1);
            }}
          >
            إعادة المحاولة
          </Button>
        ) : (
          <Skeleton className="h-32" />
        ))}
      {items?.length === 0 && <p className="text-sm text-muted">المكتبة فاضية. الجالري هيظهر مع أول ملف تضيفه ليه.</p>}
      <div className={styles.grid}>
        {items?.map((item) => (
          <article key={item.id}>
            {item.kind === 'VIDEO' ? (
              <video src={item.url} controls playsInline preload="metadata" />
            ) : (
              <SiteImage src={item.url} alt={item.alt || item.originalName} width={400} height={260} />
            )}
            <strong dir="auto" title={item.originalName}>
              {item.originalName}
            </strong>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.toggle}
                data-visible={item.inGallery}
                disabled={Boolean(busy)}
                onClick={() => update(item, 'toggle')}
              >
                {item.inGallery ? <EyeOff size={16} /> : <Eye size={16} />}
                {item.inGallery ? 'إزالة من الجالري' : 'إضافة للجالري'}
              </button>
              <button
                type="button"
                title="نسخ المسار"
                aria-label={`نسخ مسار ${item.originalName}`}
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(item.url);
                    toast.push('اتنسخ مسار الملف.');
                  } catch {
                    toast.push('تعذر نسخ المسار.', 'error');
                  }
                }}
              >
                <Copy size={16} />
              </button>
              <button
                type="button"
                title={used.has(item.url) ? 'الملف مستخدم في الموقع أو المسودة' : 'حذف من المكتبة'}
                aria-label={`حذف ${item.originalName} من المكتبة`}
                className={styles.remove}
                disabled={Boolean(busy) || used.has(item.url)}
                onClick={() => {
                  setError('');
                  setPending(item);
                }}
              >
                <Trash2 size={17} />
              </button>
            </div>
            {used.has(item.url) && <small>مستخدم في المحتوى أو المنتجات</small>}
          </article>
        ))}
      </div>
      <Dialog
        open={Boolean(pending)}
        title="حذف الملف نهائيًا؟"
        description={`هيتم حذف «${pending?.originalName ?? ''}» من المكتبة والجالري. مش هتقدر ترجع الملف بعد الحذف.`}
        onOpenChange={(open) => {
          if (!open && !busy) {
            setPending(null);
            setError('');
          }
        }}
      >
        {error && (
          <p role="alert" className="text-[#7a2e24]">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={Boolean(busy)}
            onClick={() => {
              setPending(null);
              setError('');
            }}
          >
            إلغاء
          </Button>
          <Button type="button" variant="danger" disabled={Boolean(busy)} onClick={() => pending && update(pending, 'delete')}>
            {busy ? 'جاري الحذف…' : 'حذف نهائي'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
