import * as Dialog from '@radix-ui/react-dialog';
import { ChevronDown, PackagePlus, Pencil, Save, Sparkles, Undo2, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { MediaPicker } from '@/components/ui/media-picker';
import { Switch } from '@/components/ui/switch';
import { cairo } from '@/lib/fonts';
import { descriptionTarget, shorten, titleTarget } from '@/lib/home-seo';
import type { Product } from '@/lib/types';
import styles from '@/styles/products.module.css';

type SeoFields = Pick<Product, 'seoTitle' | 'seoDescription'>;

type Props = {
  product?: Product;
  brand: string;
  categories: string[];
  saving: boolean;
  error: string;
  dirty: boolean;
  onDirty: () => void;
  onClose: () => void;
  onSave: (product: Product) => void;
};

function readDetails(form: HTMLFormElement) {
  const values = new FormData(form);
  const text = (key: string) => String(values.get(key) ?? '').trim();
  return {
    name: text('name'),
    en: text('en'),
    category: text('category'),
    price: Number(values.get('price')),
    description: String(values.get('description') ?? ''),
  };
}

function suggestSeo({ name, en, category, description }: ReturnType<typeof readDetails>, brand: string): SeoFields {
  const title = brand && !name.includes(brand) ? `${name} | ${brand}` : name;
  const label = en && en !== name ? `${name} (${en})` : name;
  const intro = category ? `${label} — ${category}` : label;
  const summary = description.trim().replace(/\s+/g, ' ') || `تعرّف على تفاصيل المنتج وسعره في متجر ${brand}.`;
  return {
    seoTitle: shorten(title.length <= titleTarget ? title : name, titleTarget),
    seoDescription: shorten(`${intro}. ${summary}`, descriptionTarget),
  };
}

export function ProductEditor({ product, brand, categories, saving, error, dirty, onDirty, onClose, onSave }: Props) {
  const [img, setImg] = useState(product?.img || '/logo.webp');
  const [video, setVideo] = useState(product?.video || '');
  const [hidden, setHidden] = useState(Boolean(product?.hidden));
  const [discard, setDiscard] = useState(false);
  const [seo, setSeo] = useState<SeoFields>({
    seoTitle: product?.seoTitle ?? '',
    seoDescription: product?.seoDescription ?? '',
  });
  const [previousSeo, setPreviousSeo] = useState<SeoFields | null>(null);
  const [seoOpen, setSeoOpen] = useState(false);
  const seoSection = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (seoOpen) seoSection.current?.scrollIntoView({ block: 'nearest' });
  }, [seoOpen]);

  function generateSeo() {
    if (!form.current) return;
    if (previousSeo) {
      setSeo(previousSeo);
      setPreviousSeo(null);
    } else {
      if (!form.current.querySelector<HTMLInputElement>('input[name="name"]')?.reportValidity()) return;
      const suggestion = suggestSeo(readDetails(form.current), brand);
      setPreviousSeo(seo);
      setSeo(suggestion);
    }
    setSeoOpen(true);
    onDirty();
  }

  function requestClose() {
    if (saving) return;
    if (dirty) setDiscard(true);
    else onClose();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || discard) return;
    const details = readDetails(event.currentTarget);
    const suggestion = suggestSeo(details, brand);
    onSave({
      id: product?.id ?? `p${Date.now()}`,
      ...details,
      img,
      video,
      imageAlt: details.name,
      hidden,
      seoTitle: seo.seoTitle.trim() || suggestion.seoTitle,
      seoDescription: seo.seoDescription.trim() || suggestion.seoDescription,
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
            form.current?.querySelector<HTMLInputElement>('input[name="name"]')?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            opener.current?.focus({ preventScroll: true });
          }}
        >
          <header>
            <Dialog.Title className="flex items-center gap-3 text-xl font-extrabold">
              {product ? <Pencil size={20} /> : <PackagePlus size={22} />}
              {product ? 'تعديل المنتج' : 'إضافة منتج'}
            </Dialog.Title>
            <Dialog.Close className={styles.close} disabled={saving} aria-label="إغلاق">
              <X size={19} />
            </Dialog.Close>
          </header>
          <form
            ref={form}
            onSubmit={submit}
            onChange={(event) => {
              // Inputs in the media library's portal are not part of this form.
              if (!event.currentTarget.contains(event.target)) return;
              setPreviousSeo(null);
              onDirty();
            }}
          >
            <div className={styles.scroll}>
              <fieldset className={styles.fields} disabled={saving}>
                <div className="grid min-w-0 content-start gap-4">
                  <Field label="اسم المنتج">
                    <Input name="name" defaultValue={product?.name} required pattern=".*\S.*" maxLength={140} />
                  </Field>
                  <Field label="الاسم الإنجليزي">
                    <Input name="en" defaultValue={product?.en} dir="ltr" maxLength={140} />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="التصنيف">
                      <Input
                        name="category"
                        list="product-categories"
                        defaultValue={product?.category}
                        required
                        pattern=".*\S.*"
                        maxLength={100}
                      />
                    </Field>
                    <datalist id="product-categories">
                      {categories.map((category) => (
                        <option key={category} value={category} />
                      ))}
                    </datalist>
                    <Field label="السعر (ج.م)">
                      <Input
                        name="price"
                        type="number"
                        min={0}
                        max={10000000}
                        step="0.01"
                        defaultValue={product?.price}
                        required
                      />
                    </Field>
                  </div>
                  <Field label="وصف المنتج">
                    <Textarea name="description" defaultValue={product?.description} maxLength={500} />
                  </Field>
                  <Switch
                    label="ظاهر في المتجر"
                    checked={!hidden}
                    onCheckedChange={(checked) => {
                      setHidden(!checked);
                      onDirty();
                    }}
                  />
                </div>
                <div className={styles.media}>
                  <Field label="صورة المنتج">
                    <MediaPicker
                      label="صورة المنتج"
                      value={img}
                      allowReset={false}
                      onChange={(value) => {
                        setImg(value);
                        onDirty();
                      }}
                    />
                  </Field>
                  <Field label="فيديو المنتج (اختياري)">
                    <MediaPicker
                      accept="video"
                      label="فيديو المنتج"
                      value={video}
                      onChange={(value) => {
                        setVideo(value);
                        onDirty();
                      }}
                    />
                  </Field>
                </div>
                <section ref={seoSection} className={styles.seo}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      aria-expanded={seoOpen}
                      aria-controls="product-seo"
                      className="flex min-h-11 items-center gap-2 font-bold"
                      onClick={() => setSeoOpen(!seoOpen)}
                    >
                      تحسين محركات البحث (SEO)
                      <ChevronDown size={17} className={seoOpen ? 'rotate-180' : ''} />
                    </button>
                    <Button type="button" variant="secondary" onClick={generateSeo}>
                      {previousSeo ? <Undo2 size={16} /> : <Sparkles size={16} />}
                      {previousSeo ? 'تراجع عن التوليد' : 'توليد تلقائي'}
                    </Button>
                  </div>
                  <div id="product-seo" hidden={!seoOpen} className="grid gap-4 pt-3">
                    <p className="text-sm text-muted">أي حقل تسيبه فاضي هيتولّد تلقائيًا عند الحفظ.</p>
                    <Field label="عنوان SEO">
                      <Input
                        name="seoTitle"
                        value={seo.seoTitle}
                        onChange={(event) => setSeo({ ...seo, seoTitle: event.target.value })}
                      />
                    </Field>
                    <Field label="وصف SEO">
                      <Textarea
                        name="seoDescription"
                        value={seo.seoDescription}
                        onChange={(event) => setSeo({ ...seo, seoDescription: event.target.value })}
                      />
                    </Field>
                  </div>
                </section>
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
