import * as Dialog from '@radix-ui/react-dialog';
import { MessageCircle, Pencil, Save, X } from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { MediaPicker } from '@/components/ui/media-picker';
import { Switch } from '@/components/ui/switch';
import { cairo } from '@/lib/fonts';
import type { ConsultCategory, ConsultExpert, ConsultPackage } from '@/lib/types';
import styles from '@/styles/consult-editor.module.css';

type Kind = 'category' | 'package' | 'expert';

type Props = {
  kind: Kind;
  item?: ConsultCategory | ConsultPackage | ConsultExpert;
  saving: boolean;
  error: string;
  dirty: boolean;
  onDirty: () => void;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => void;
};

export function ConsultEditor({ kind, item, saving, error, dirty, onDirty, onClose, onSave }: Props) {
  const category = kind === 'category' ? (item as ConsultCategory | undefined) : undefined;
  const pack = kind === 'package' ? (item as ConsultPackage | undefined) : undefined;
  const expert = kind === 'expert' ? (item as ConsultExpert | undefined) : undefined;
  const [image, setImage] = useState(category?.image || expert?.image || '');
  const [hidden, setHidden] = useState(Boolean(item && 'hidden' in item && item.hidden));
  const [requiresPhoto, setRequiresPhoto] = useState(Boolean(pack?.requiresPhoto));
  const [available, setAvailable] = useState(expert?.available !== false);
  const [discard, setDiscard] = useState(false);
  const opener = useRef<HTMLElement | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const title = kind === 'category' ? 'مجال الاستشارة' : kind === 'package' ? 'باقة الاستشارة' : 'خبير الاستشارة';
  const firstField = kind === 'expert' ? 'name' : 'title';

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
    if (kind === 'category') {
      onSave({ title: text('title'), body: text('body'), image, hidden });
      return;
    }
    if (kind === 'package') {
      onSave({
        title: text('title'),
        body: text('body'),
        duration: text('duration'),
        price: Number(text('price')),
        requiresPhoto,
        hidden,
      });
      return;
    }
    onSave({
      name: text('name'),
      title: text('title'),
      specialty: text('specialty'),
      years: Number(text('years')),
      image,
      available,
      hidden,
    });
  }

  return (
    <Dialog.Root open onOpenChange={(open) => !open && requestClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={`${styles.editor} ${cairo.className}`}
          dir="rtl"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            if (document.activeElement instanceof HTMLElement) opener.current = document.activeElement;
            form.current?.querySelector<HTMLInputElement>(`input[name="${firstField}"]`)?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          <header>
            <Dialog.Title className="flex items-center gap-3 text-xl font-extrabold">
              {item ? <Pencil size={20} /> : <MessageCircle size={22} />}
              {item ? `تعديل ${title}` : `إضافة ${title}`}
            </Dialog.Title>
            <Dialog.Close className={styles.close} disabled={saving} aria-label="إغلاق">
              <X size={18} />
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
                {kind === 'category' && (
                  <>
                    <Field label="اسم المجال">
                      <Input name="title" required minLength={2} maxLength={120} defaultValue={category?.title} />
                    </Field>
                    <Field label="الوصف">
                      <Textarea name="body" required minLength={4} maxLength={600} defaultValue={category?.body} />
                    </Field>
                    <MediaPicker
                      label="صورة المجال"
                      hint="تظهر في صفحة الاستشارة."
                      value={image}
                      onChange={(value) => {
                        setImage(value);
                        onDirty();
                      }}
                    />
                  </>
                )}
                {kind === 'package' && (
                  <>
                    <Field label="اسم الباقة">
                      <Input name="title" required minLength={2} maxLength={120} defaultValue={pack?.title} />
                    </Field>
                    <Field label="الوصف">
                      <Textarea name="body" required minLength={4} maxLength={600} defaultValue={pack?.body} />
                    </Field>
                    <div className={styles.pair}>
                      <Field label="المدة أو وقت الرد">
                        <Input name="duration" maxLength={80} defaultValue={pack?.duration} />
                      </Field>
                      <Field label="السعر بالجنيه">
                        <Input name="price" type="number" min={0} step="0.01" required defaultValue={pack?.price ?? 0} />
                      </Field>
                    </div>
                    <div className={styles.toggles}>
                      <Switch
                        label="الصورة مطلوبة"
                        checked={requiresPhoto}
                        onCheckedChange={(checked) => {
                          setRequiresPhoto(checked);
                          onDirty();
                        }}
                      />
                      <Switch
                        label="مخفي من الصفحة"
                        checked={hidden}
                        onCheckedChange={(checked) => {
                          setHidden(checked);
                          onDirty();
                        }}
                      />
                    </div>
                  </>
                )}
                {kind === 'expert' && (
                  <>
                    <Field label="الاسم">
                      <Input name="name" required minLength={2} maxLength={120} defaultValue={expert?.name} />
                    </Field>
                    <div className={styles.pair}>
                      <Field label="المسمى">
                        <Input name="title" required minLength={2} maxLength={120} defaultValue={expert?.title} />
                      </Field>
                      <Field label="التخصص">
                        <Input name="specialty" required minLength={2} maxLength={120} defaultValue={expert?.specialty} />
                      </Field>
                    </div>
                    <Field label="سنوات الخبرة">
                      <Input name="years" type="number" min={0} max={70} required defaultValue={expert?.years ?? 0} />
                    </Field>
                    <MediaPicker
                      label="صورة الخبير"
                      hint="تظهر في شريط الخبراء."
                      value={image}
                      onChange={(value) => {
                        setImage(value);
                        onDirty();
                      }}
                    />
                    <div className={styles.toggles}>
                      <Switch
                        label="متاح للحجز"
                        checked={available}
                        onCheckedChange={(checked) => {
                          setAvailable(checked);
                          onDirty();
                        }}
                      />
                      <Switch
                        label="مخفي من الصفحة"
                        checked={hidden}
                        onCheckedChange={(checked) => {
                          setHidden(checked);
                          onDirty();
                        }}
                      />
                    </div>
                  </>
                )}
                {kind === 'category' && (
                  <div className={styles.toggles}>
                    <Switch
                      label="مخفي من الصفحة"
                      checked={hidden}
                      onCheckedChange={(checked) => {
                        setHidden(checked);
                        onDirty();
                      }}
                    />
                  </div>
                )}
                {error ? (
                  <p role="alert" className="font-bold text-[#7a2e24]">
                    {error}
                  </p>
                ) : null}
              </fieldset>
            </div>
            <footer>
              <Button type="button" variant="secondary" onClick={requestClose}>
                إلغاء
              </Button>
              <Button type="submit" disabled={saving}>
                <Save size={16} /> {saving ? 'جاري الحفظ…' : 'حفظ'}
              </Button>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
      <ConfirmDialog
        open={discard}
        title="تجاهل التعديلات؟"
        description="فيه تعديلات لسه ما اتحفظتش."
        confirmLabel="خروج من غير حفظ"
        onOpenChange={setDiscard}
        onConfirm={onClose}
      />
    </Dialog.Root>
  );
}
