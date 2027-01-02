'use client';

import { FormEvent, useMemo, useState } from 'react';
import { ImageUp } from 'lucide-react';
import { Field, Input, Textarea } from '@/components/ui/field';
import type { ConsultCatalog, SiteCopy } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/consult.module.css';

function money(value: number) {
  return `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(value)} ج.م.`;
}

export function ConsultForm({
  catalog,
  copy,
  categoryId,
  packageId,
  expertId,
}: {
  catalog: ConsultCatalog;
  copy: SiteCopy;
  categoryId: string;
  packageId: string;
  expertId: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [photoName, setPhotoName] = useState('');
  const category = catalog.categories.find((item) => item.id === categoryId);
  const pack = catalog.packages.find((item) => item.id === packageId);
  const expert = catalog.experts.find((item) => item.id === expertId);
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !category || !pack) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    body.set('categoryId', category.id);
    body.set('packageId', pack.id);
    body.set('expertId', expert?.id ?? '');
    body.set('idempotencyKey', idempotencyKey);
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/v1/consult/requests', { method: 'POST', body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'تعذر إرسال طلب الاستشارة.');
      setDone(data.number || '');
      form.reset();
      setPhotoName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال طلب الاستشارة.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className={styles.success} role="status">
        <strong>{copy.consultSubmitted || 'وصلنا طلبك. هنتواصل معاك قريبًا.'}</strong>
        <span>رقم الطلب {done}</span>
      </div>
    );
  }

  return (
    <form className={styles.form} id="consult-form" onSubmit={submit}>
      <aside className={styles.summary}>
        <span>{copy.consultChoice || 'اختيارك'}</span>
        <strong>{pack ? pack.title : 'اختار نوع الاستشارة'}</strong>
        <span>{category?.title || 'اختار المجال'}</span>
        <span>{expert?.name || copy.consultAnyExpert || 'رشّحوا لي خبير'}</span>
        {pack ? <b>{money(pack.price)}</b> : null}
      </aside>
      <div className={styles.fields}>
        <Field label={copy.consultName || 'الاسم'}>
          <Input name="customerName" required minLength={2} maxLength={120} autoComplete="name" />
        </Field>
        <Field label={copy.consultPhone || 'رقم الهاتف'}>
          <Input name="phone" type="tel" dir="ltr" required maxLength={28} autoComplete="tel" placeholder="01xxxxxxxxx" />
        </Field>
        <Field label={copy.consultLocation || 'المكان أو المزرعة'}>
          <Input name="location" required minLength={2} maxLength={200} autoComplete="address-level2" />
        </Field>
        <Field label={copy.consultCrop || 'المحصول (اختياري)'}>
          <Input name="crop" maxLength={80} placeholder="مثال: طماطم" />
        </Field>
        <div className={styles.wide}>
          <Field label={copy.consultNotes || 'وصف المشكلة'}>
            <Textarea name="notes" maxLength={1500} required minLength={8} />
          </Field>
        </div>
        <label className={`${styles.upload} ${styles.wide}`}>
          <ImageUp size={22} strokeWidth={1.6} aria-hidden />
          <strong>
            {copy.consultPhoto || 'صورة المشكلة'}
            {pack?.requiresPhoto ? '' : ' (اختياري)'}
          </strong>
          <span>{photoName || 'JPG · PNG · WebP · حتى 8 ميجا'}</span>
          <input
            name="photo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required={Boolean(pack?.requiresPhoto)}
            onChange={(event) => setPhotoName(event.target.files?.[0]?.name || '')}
          />
        </label>
      </div>
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
      <button className={ui.primary} disabled={busy || !category || !pack}>
        {busy ? 'جاري الإرسال…' : copy.consultSubmit || 'إرسال طلب الاستشارة'}
      </button>
    </form>
  );
}
