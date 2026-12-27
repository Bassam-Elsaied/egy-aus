import * as Dialog from '@radix-ui/react-dialog';
import { Handshake, Pencil, Save, X } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { MediaPicker } from '@/components/ui/media-picker';
import { Switch } from '@/components/ui/switch';
import { cairo } from '@/lib/fonts';
import type { Service, ServiceAction } from '@/lib/types';
import styles from '@/styles/products.module.css';

type Props = {
  service?: Service;
  saving: boolean;
  error: string;
  dirty: boolean;
  onDirty: () => void;
  onClose: () => void;
  onSave: (service: Service) => void;
};

const actions: Array<[ServiceAction, string]> = [
  ['', 'من غير زر إضافي'],
  ['shop', 'زر المتجر'],
  ['doctor', 'زر تشخيص النبات'],
];

export function ServiceEditor({ service, saving, error, dirty, onDirty, onClose, onSave }: Props) {
  const [image, setImage] = useState(service?.image || '/fields.webp');
  const [video, setVideo] = useState(service?.video || '');
  const [hidden, setHidden] = useState(Boolean(service?.hidden));
  const [discard, setDiscard] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const form = useRef<HTMLFormElement>(null);

  function requestClose() {
    if (saving) return;
    if (dirty) setDiscard(true);
    else onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || discard) return;
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) ?? '').trim();
    const action = text('action');
    onSave({
      id: service?.id ?? `s${Date.now()}`,
      title: text('title'),
      body: text('body'),
      details: text('details'),
      image,
      video,
      action: action === 'shop' || action === 'doctor' ? action : '',
      hidden,
    });
  }

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) requestClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.editor} ${cairo.className}`}
          dir="rtl"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
            form.current?.querySelector<HTMLInputElement>('input[name="title"]')?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          <header>
            <Dialog.Title className="flex items-center gap-3 text-xl font-extrabold">
              {service ? <Pencil size={20} /> : <Handshake size={22} />}
              {service ? 'تعديل الخدمة' : 'إضافة خدمة'}
            </Dialog.Title>
            <Dialog.Close className={styles.close} disabled={saving} aria-label="إغلاق">
              <X size={19} />
            </Dialog.Close>
          </header>
          <form
            ref={form}
            onSubmit={submit}
            onChange={(event) => {
              if (!event.currentTarget.contains(event.target)) return;
              onDirty();
            }}
          >
            <div className={styles.scroll}>
              <fieldset className={styles.fields} disabled={saving}>
                <div className="grid min-w-0 content-start gap-4">
                  <Field label="اسم الخدمة">
                    <Input name="title" defaultValue={service?.title} required pattern=".*\S.*" maxLength={140} />
                  </Field>
                  <Field label="وصف مختصر للكارت">
                    <Textarea name="body" defaultValue={service?.body} required maxLength={600} />
                  </Field>
                  <Field label="تفاصيل صفحة الخدمة">
                    <Textarea name="details" defaultValue={service?.details} required maxLength={2200} />
                  </Field>
                  <Field label="زر إضافي في صفحة الخدمة">
                    <select
                      name="action"
                      defaultValue={service?.action || ''}
                      className="min-h-11 rounded-2xl border border-line bg-white px-3 py-2.5 font-medium text-ink"
                    >
                      {actions.map(([value, label]) => (
                        <option key={value || 'none'} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Switch
                    label="ظاهرة في الموقع"
                    checked={!hidden}
                    onCheckedChange={(checked) => {
                      setHidden(!checked);
                      onDirty();
                    }}
                  />
                </div>
                <div className={styles.media}>
                  <Field label="صورة الخدمة">
                    <MediaPicker
                      label="صورة الخدمة"
                      value={image}
                      allowReset={false}
                      onChange={(value) => {
                        setImage(value);
                        onDirty();
                      }}
                    />
                  </Field>
                  <Field label="فيديو الخدمة (اختياري)">
                    <MediaPicker
                      accept="video"
                      label="فيديو الخدمة"
                      value={video}
                      onChange={(value) => {
                        setVideo(value);
                        onDirty();
                      }}
                    />
                  </Field>
                </div>
              </fieldset>
            </div>
            <footer>
              {error && (
                <p role="alert" className="w-full text-sm font-bold text-[#7a2e24]">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={saving}>
                <Save size={16} /> {saving ? 'جاري الحفظ…' : 'حفظ ونشر'}
              </Button>
              <Button type="button" variant="secondary" disabled={saving} onClick={requestClose}>
                إلغاء
              </Button>
            </footer>
          </form>
          <ConfirmDialog
            open={discard}
            title="تجاهل التعديلات؟"
            description="لو قفلت دلوقتي، هتفقد التعديلات اللي ما اتحفظتش."
            confirmLabel="تجاهل التعديلات"
            onConfirm={onClose}
            onOpenChange={setDiscard}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
