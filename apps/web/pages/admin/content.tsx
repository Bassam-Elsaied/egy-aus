import Head from 'next/head';
import { useRouter } from 'next/router';
import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowUpLeft,
  GalleryHorizontal,
  Images,
  LayoutPanelTop,
  Briefcase,
  Handshake,
  Leaf,
  MessageCircle,
  MonitorPlay,
  PanelBottom,
  PanelTop,
  Quote,
  RotateCcw,
  Save,
  ScanLine,
  ShoppingBag,
  Sprout,
  Store,
  type LucideIcon,
} from 'lucide-react';
import { AdminShell } from '@/components/layouts/admin-shell';
import { MediaLibrary } from '@/components/admin/media-library';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { MediaPicker } from '@/components/ui/media-picker';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireContent } from '@/lib/admin-ssr';
import { sectionCopy } from '@/lib/section-copy';
import { changeImage, pageImages, siteImage, videoPoster } from '@/lib/site-images';
import type { Published, SiteContent } from '@/lib/types';
import { useUnsavedWarning } from '@/lib/unsaved';
import styles from '@/styles/content-editor.module.css';

type TextKey =
  | 'brand'
  | 'headline'
  | 'accent'
  | 'heroButton'
  | 'intro'
  | 'tagline'
  | 'shopTitle'
  | 'doctorTitle'
  | 'doctorIntro'
  | 'doctorButton'
  | 'careersTitle'
  | 'careersIntro'
  | 'careersButton'
  | 'servicesTitle'
  | 'servicesIntro'
  | 'servicesButton'
  | 'consultTitle'
  | 'consultIntro'
  | 'consultButton'
  | 'aboutTitle'
  | 'about'
  | 'footer'
  | 'address'
  | 'phone'
  | 'email';
type TextField = [TextKey | `copy.${string}`, string, 'long'?];
type Section = {
  value: string;
  label: string;
  icon: LucideIcon;
  description: string;
  fields: TextField[];
  image?: keyof typeof pageImages;
  visibility?: 'showShop' | 'showDoctor' | 'showAbout' | 'showCareers' | 'showServices' | 'showConsult';
};

const sections: Section[] = [
  {
    value: 'hero',
    label: 'الغلاف الرئيسي',
    icon: LayoutPanelTop,
    image: 'heroImage',
    description: 'العنوان والصورة اللي بيشوفهم الزائر أول ما يفتح الموقع.',
    fields: [
      ['headline', 'العنوان الرئيسي'],
      ['accent', 'السطر الثاني'],
      ['heroButton', 'نص زر المتجر'],
    ],
  },
  {
    value: 'entrance',
    label: 'حركة الدخول',
    icon: MonitorPlay,
    description: 'حركة أوراق الشجر اللي بتظهر قبل الغلاف عند فتح الصفحة الرئيسية.',
    fields: [],
  },
  {
    value: 'navigation',
    label: 'شريط التنقل',
    icon: PanelTop,
    image: 'logo',
    description: 'الشعار واسم الشركة وروابط القائمة بتظهر كمان في الفوتر.',
    fields: [
      ['brand', 'اسم الشركة'],
      ['copy.navHome', 'رابط الرئيسية'],
      ['copy.navShop', 'رابط المتجر'],
      ['copy.navServices', 'رابط الخدمات'],
      ['copy.navConsult', 'رابط الاستشارة'],
      ['copy.navDoctor', 'رابط التشخيص'],
      ['copy.navCareers', 'رابط الوظائف'],
      ['copy.navAbout', 'رابط الشركة'],
      ['copy.cartOpen', 'زر السلة'],
    ],
  },
  {
    value: 'intro',
    label: 'نبذة ترحيبية',
    icon: Quote,
    description: 'الفقرة اللي بتظهر بعد الغلاف. السطر التعريفي بيظهر كمان مع اسم الشركة.',
    fields: [
      ['tagline', 'السطر التعريفي'],
      ['intro', 'نص المقدمة', 'long'],
    ],
  },
  {
    value: 'cards',
    label: 'بطاقات الأقسام',
    icon: GalleryHorizontal,
    description: 'عنوان وصورة كل بطاقة تحت المقدمة. سيب العنوان فاضي لاستخدام اسم القسم تلقائيًا.',
    fields: [],
  },
  {
    value: 'shop',
    label: 'المتجر',
    icon: Store,
    visibility: 'showShop',
    description: 'عنوان المتجر ونصوص البحث وأزرار المنتجات.',
    fields: [
      ['shopTitle', 'عنوان المتجر'],
      ['copy.shopEyebrow', 'السطر فوق العنوان'],
      ['copy.searchPlaceholder', 'نص البحث'],
      ['copy.allCategories', 'كل التصنيفات'],
      ['copy.emptySearch', 'رسالة عدم وجود نتائج'],
      ['copy.showAllProducts', 'زر عرض الكل'],
      ['copy.addToCart', 'زر إضافة المنتج'],
      ['copy.missingDescription', 'بديل وصف المنتج الناقص'],
    ],
  },
  {
    value: 'doctor',
    label: 'تشخيص النبات',
    icon: ScanLine,
    image: 'doctor',
    visibility: 'showDoctor',
    description: 'قسم التشخيص في الصفحة الرئيسية والزر المؤدي لصفحة الفحص.',
    fields: [
      ['doctorTitle', 'عنوان التشخيص'],
      ['doctorIntro', 'وصف التشخيص', 'long'],
      ['doctorButton', 'نص زر التشخيص'],
    ],
  },
  {
    value: 'careers',
    label: 'التوظيف',
    icon: Briefcase,
    visibility: 'showCareers',
    description: 'صفحة الوظائف في الموقع. تقدر تخفيها بالكامل من هنا، وتضيف الوظائف والتقديمات من صفحة التوظيف.',
    fields: [
      ['careersTitle', 'عنوان الصفحة'],
      ['careersIntro', 'وصف الصفحة', 'long'],
      ['careersButton', 'نص زر التوظيف'],
      ['copy.careersEyebrow', 'السطر فوق العنوان'],
      ['copy.careersSearchPlaceholder', 'نص البحث'],
      ['copy.careersEmpty', 'رسالة عدم وجود وظائف'],
      ['copy.careersApply', 'زر التقديم'],
    ],
  },
  {
    value: 'services',
    label: 'الخدمات',
    icon: Handshake,
    image: 'servicesPage',
    visibility: 'showServices',
    description: 'عنوان صفحة الخدمات ونصوصها. تعديل الكروت وإضافة خدمات جديدة من صفحة الخدمات.',
    fields: [
      ['servicesTitle', 'عنوان الصفحة'],
      ['servicesIntro', 'وصف الصفحة', 'long'],
      ['copy.servicesMore', 'زر عرض المزيد'],
      ['copy.serviceDetails', 'رابط تفاصيل الخدمة'],
      ['copy.servicesRelated', 'عنوان الخدمات التانية'],
      ['copy.servicesEyebrow', 'السطر فوق العنوان'],
      ['copy.servicesShopLink', 'رابط المتجر من الخدمات'],
      ['copy.servicesDoctorLink', 'رابط التشخيص من الخدمات'],
      ['copy.servicesContactTitle', 'عنوان التواصل'],
      ['copy.servicesContactBody', 'نص التواصل', 'long'],
    ],
  },
  {
    value: 'consult',
    label: 'الاستشارة',
    icon: MessageCircle,
    visibility: 'showConsult',
    description: 'عنوان صفحة الاستشارة ونصوص الحجز. المجالات والباقات والخبراء والطلبات من صفحة الاستشارة.',
    fields: [
      ['consultTitle', 'عنوان الصفحة'],
      ['consultIntro', 'وصف الصفحة', 'long'],
      ['consultButton', 'نص زر الاستشارة'],
      ['copy.consultEyebrow', 'السطر فوق العنوان'],
      ['copy.consultProblemTitle', 'عنوان اختيار المشكلة'],
      ['copy.consultMethodTitle', 'عنوان الباقات'],
      ['copy.consultContinue', 'زر إكمال الحجز'],
      ['copy.consultExpertsTitle', 'عنوان الخبراء'],
      ['copy.consultPackagesTitle', 'عنوان الأسعار'],
      ['copy.consultFormTitle', 'عنوان نموذج الحجز'],
      ['copy.consultSubmit', 'زر إرسال الطلب'],
      ['copy.consultSubmitted', 'رسالة نجاح الطلب'],
      ['copy.consultTrustTitle', 'عنوان التوصية'],
      ['copy.consultTrustBody', 'نص التوصية', 'long'],
    ],
  },
  {
    value: 'about',
    label: 'عن الشركة',
    icon: Sprout,
    image: 'about',
    visibility: 'showAbout',
    description: 'نبذة الشركة وعنوانها وطرق التواصل معها.',
    fields: [
      ['aboutTitle', 'عنوان القسم'],
      ['about', 'نبذة الشركة', 'long'],
      ['address', 'العنوان'],
      ['copy.registerLabel', 'نص رابط السجل التجاري'],
      ['copy.contactCall', 'زر الاتصال'],
      ['copy.contactEmail', 'زر البريد'],
    ],
  },
  {
    value: 'gallery',
    label: 'جالري',
    icon: Images,
    description: 'القسم ورابطه بيظهروا تلقائيًا لما يكون فيه صور أو فيديوهات معروضة.',
    fields: [
      ['copy.galleryTitle', 'عنوان الجالري ورابط القائمة'],
      ['copy.galleryMore', 'زر عرض المزيد'],
    ],
  },
  {
    value: 'footer',
    label: 'الفوتر',
    icon: PanelBottom,
    image: 'footer',
    description: 'الصورة العريضة وبيانات التواصل وحقوق النشر أسفل الموقع.',
    fields: [
      ['footer', 'حقوق النشر'],
      ['copy.backTop', 'زر الرجوع لأعلى الصفحة'],
      ['phone', 'هاتف التواصل'],
      ['email', 'البريد الإلكتروني'],
      ['copy.developerCredit', 'نص رابط مطوّر الموقع'],
    ],
  },
  {
    value: 'diagnosis',
    label: 'صفحة الفحص',
    icon: Leaf,
    image: 'doctorPage',
    description: 'تعليمات رفع الصورة والصورة البديلة قبل اختيار صورة النبات.',
    fields: [
      ['copy.doctorPageTitle', 'عنوان الصفحة'],
      ['copy.doctorInstructions', 'تعليمات الفحص', 'long'],
      ['copy.doctorUploadLabel', 'زر اختيار الصورة'],
      ['copy.doctorRetry', 'زر إعادة الفحص'],
      ['copy.doctorResultTitle', 'عنوان النتيجة'],
      ['copy.backHome', 'رابط الرجوع للموقع'],
    ],
  },
  {
    value: 'cart',
    label: 'سلة الطلبات',
    icon: ShoppingBag,
    description: 'النصوص اللي بتظهر في السلة وأثناء تأكيد الطلب.',
    fields: [
      ['copy.cartTitle', 'عنوان السلة'],
      ['copy.cartEmpty', 'رسالة السلة الفارغة'],
      ['copy.cartTotal', 'الإجمالي'],
      ['copy.checkoutTitle', 'عنوان بيانات التوصيل'],
      ['copy.customerName', 'الاسم'],
      ['copy.customerPhone', 'الهاتف'],
      ['copy.customerAddress', 'العنوان'],
      ['copy.customerNotes', 'الملاحظات'],
      ['copy.checkoutSubmit', 'زر حفظ الطلب'],
      ['copy.orderSaved', 'رسالة نجاح الطلب'],
      ['copy.reopenWhatsapp', 'زر إعادة فتح واتساب'],
      ['copy.checkoutHint', 'تعليمات تأكيد الطلب', 'long'],
    ],
  },
];

const cards = ['shopTile', 'doctorTile', 'aboutTile'] as const;
const limits: Partial<Record<TextKey, number>> = { about: 2500, intro: 600, doctorIntro: 600, careersIntro: 600, servicesIntro: 600, consultIntro: 600 };

function fieldValue(draft: SiteContent, key: TextField[0]): string {
  if (!key.startsWith('copy.')) return draft[key as TextKey];
  const name = key.slice(5);
  const defaults = sectionCopy(draft);
  return draft.copy[name] ?? String(defaults[name as keyof typeof defaults] ?? '');
}

type EditorProps = { draft: SiteContent; onChange: (draft: SiteContent) => void };

function SectionEditor({ section, draft, onChange }: EditorProps & { section: Section }) {
  const { visibility, image, value } = section;
  const labels = sectionCopy(draft);

  function updateCopy(name: string, text: string) {
    const copy = { ...draft.copy, [name]: text };
    if ((!text && name.endsWith('TileTitle')) || (name === 'showEntrance' && text === 'true')) delete copy[name];
    onChange({ ...draft, copy });
  }

  function field([key, label, kind]: TextField) {
    const props = {
      name: key,
      value: fieldValue(draft, key),
      required: key !== 'address',
      maxLength: limits[key as TextKey] ?? 1200,
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const text = event.target.value;
        if (key.startsWith('copy.')) updateCopy(key.slice(5), text);
        else onChange({ ...draft, [key]: text });
      },
    };
    return (
      <Field key={key} label={label}>
        {kind === 'long' ? (
          <Textarea {...props} />
        ) : (
          <Input
            {...props}
            dir={key === 'email' || key === 'phone' ? 'ltr' : 'auto'}
            type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'}
          />
        )}
      </Field>
    );
  }

  function picture(slot: keyof typeof pageImages) {
    const [label, original, hint] = pageImages[slot];
    const src = siteImage(draft, slot);
    return (
      <MediaPicker
        label={label}
        value={src}
        contain={slot === 'logo' || slot === 'footer'}
        hint={slot === 'heroImage' && draft.heroVideo ? 'الفيديو ظاهر بدل الصورة' : hint}
        allowReset={src !== original}
        resetLabel="استعادة الأصل"
        onChange={(next) => onChange(changeImage(draft, slot, next))}
        overlay={
          slot === 'heroImage' && !draft.heroVideo ? (
            <span aria-hidden className={styles.heroText}>
              <strong>
                {draft.headline} {draft.accent}
              </strong>
              {draft.showShop && <span>{draft.heroButton}</span>}
            </span>
          ) : null
        }
      />
    );
  }

  return (
    <section className={styles.section} data-section={value}>
      <header>
        <div>
          <h2>{section.label}</h2>
          <p>{section.description}</p>
        </div>
        {visibility && (
          <Switch
            label="إظهار القسم"
            checked={
              visibility === 'showServices'
                ? draft.showServices !== false
                : visibility === 'showConsult'
                  ? draft.showConsult !== false
                  : draft[visibility]
            }
            onCheckedChange={(checked) => onChange({ ...draft, [visibility]: checked })}
          />
        )}
      </header>
      {value === 'entrance' && (
        <div className={styles.entrance}>
          <Switch
            label="تشغيل حركة الدخول"
            checked={labels.showEntrance}
            onCheckedChange={(enabled) => updateCopy('showEntrance', String(enabled))}
          />
        </div>
      )}
      {value === 'cards' && (
        <div className={styles.cards}>
          {cards.map((slot) => {
            const key = `${slot}Title` as const;
            return (
              <div key={slot}>
                {picture(slot)}
                <Field label={`عنوان ${pageImages[slot][0]}`}>
                  <Input
                    value={draft.copy[key] ?? ''}
                    maxLength={120}
                    placeholder={labels[key]}
                    onChange={(event) => updateCopy(key, event.target.value)}
                  />
                </Field>
              </div>
            );
          })}
        </div>
      )}
      {section.fields.length > 0 && (
        <div className={styles.layout} data-split={Boolean(image || value === 'intro')}>
          <div className={styles.fields}>
            {section.fields.map(field)}
            {value === 'shop' && (
              <a href="/admin/products" target="_blank" rel="noopener noreferrer" className={styles.link}>
                تعديل المنتجات وصورها <ArrowUpLeft size={17} />
              </a>
            )}
            {value === 'careers' && (
              <a href="/admin/jobs" target="_blank" rel="noopener noreferrer" className={styles.link}>
                إدارة الوظائف والتقديمات <ArrowUpLeft size={17} />
              </a>
            )}
            {value === 'services' && (
              <a href="/admin/services" className={styles.link}>
                تعديل وإضافة الخدمات <ArrowUpLeft size={17} />
              </a>
            )}
            {value === 'consult' && (
              <a href="/admin/consult" className={styles.link}>
                إدارة المجالات والباقات والخبراء والطلبات <ArrowUpLeft size={17} />
              </a>
            )}
          </div>
          {image && (
            <div className={styles.media}>
              {picture(image)}
            </div>
          )}
          {value === 'intro' && (
            <div className={styles.quote}>
              <strong>
                {draft.brand} {draft.tagline}
              </strong>
              <p>{draft.intro}</p>
            </div>
          )}
        </div>
      )}
      {value === 'gallery' && <MediaLibrary draft={draft} />}
      {value === 'hero' && (
        <details className={styles.video} open={Boolean(draft.heroVideo)}>
          <summary>
            فيديو الغلاف <small>اختياري</small>
          </summary>
          <div>
            <MediaPicker
              label="فيديو الغلاف"
              accept="video"
              hint="الفيديو بيظهر بدل صورة الغلاف"
              value={draft.heroVideo}
              onChange={(heroVideo) => onChange({ ...draft, heroVideo })}
            />
            <MediaPicker
              label="غلاف الفيديو"
              hint="قبل تشغيل الفيديو"
              value={videoPoster(draft)}
              resetLabel="استخدام الغلاف الرئيسي"
              allowReset={Boolean(draft.heroPoster)}
              onChange={(heroPoster) => onChange({ ...draft, heroPoster })}
            />
          </div>
        </details>
      )}
    </section>
  );
}

export default function AdminContent({ user }: { user: { role: string } }) {
  const router = useRouter();
  const toast = useToast();
  const [data, setData] = useState<Published | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [tab, setTab] = useState(router.query.tab === 'gallery' ? 'gallery' : 'hero');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const dirty = Boolean(data && draft && JSON.stringify(data.content) !== JSON.stringify(draft));
  useUnsavedWarning(dirty);

  useEffect(() => {
    adminFetch('/api/v1/admin/content')
      .then((payload: Published) => {
        const content = {
          ...payload.content,
          servicesTitle: payload.content.servicesTitle || 'خدمات تغذية النبات من الخلط للتوريد',
          servicesIntro:
            payload.content.servicesIntro ||
            'خلط وتعبئة الأسمدة ومخصبات التربة والمبيدات الزراعية، مع توريد المركبات وتشخيص النبات.',
          servicesButton: payload.content.servicesButton || 'تعرّف على الخدمات',
          showServices: payload.content.showServices !== false,
          consultTitle: payload.content.consultTitle || 'خبير التغذية على بُعد خطوتين',
          consultIntro:
            payload.content.consultIntro ||
            'اختار المشكلة، وبعدين طريقة الرد. السعر ووقت التواصل ظاهرين قبل ما تبعت الطلب.',
          consultButton: payload.content.consultButton || 'احجز استشارة',
          showConsult: payload.content.showConsult !== false,
        };
        setData({ ...payload, content });
        setDraft(content);
      })
      .catch((err) => setError(err.message));
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!data || !draft || saving || !dirty) return;
    // Radix unmounts inactive tabs, so native form validation alone would miss their fields.
    for (const section of sections) {
      for (const [key, label] of section.fields) {
        const text = fieldValue(draft, key).trim();
        if (
          (key !== 'address' && !text) ||
          (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) ||
          (key === 'phone' && !/^\+?[0-9 ()-]{6,28}$/.test(text))
        ) {
          setTab(section.value);
          setError(`راجع حقل «${label}» في ${section.label}.`);
          requestAnimationFrame(() => document.getElementsByName(key)[0]?.focus());
          return;
        }
      }
    }
    setSaving(true);
    setError('');
    try {
      const result = await adminFetch('/api/v1/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ revision: data.revision, content: draft }),
      });
      setData({ revision: result.revision, content: draft });
      toast.push('اتحفظ المحتوى واتنشر.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>محتوى الموقع</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <form onSubmit={submit} noValidate>
        <div className={styles.bar}>
          <h1>محتوى الموقع</h1>
          {draft && (
            <div>
              {dirty && (
                <button
                  type="button"
                  disabled={saving}
                  className={styles.undo}
                  onClick={() => {
                    if (data && window.confirm('تلغي كل التعديلات غير المنشورة؟')) {
                      setDraft(data.content);
                      setError('');
                    }
                  }}
                >
                  <RotateCcw size={16} /> تراجع
                </button>
              )}
              <Button type="submit" disabled={!dirty || saving}>
                <Save size={17} /> {saving ? 'جاري النشر…' : 'حفظ ونشر'}
              </Button>
            </div>
          )}
          {error && (
            <p role="alert" className="font-bold text-[#7a2e24]">
              {error}
            </p>
          )}
        </div>
        {!draft && !error && <Skeleton className="h-48" />}
        {draft && (
          <Tabs
            value={tab}
            onValueChange={setTab}
            tabs={sections.map((section) => ({
              ...section,
              content: (
                <SectionEditor
                  section={section}
                  draft={draft}
                  onChange={(next) => {
                    setDraft(next);
                    setError('');
                  }}
                />
              ),
            }))}
          />
        )}
      </form>
    </AdminShell>
  );
}

export const getServerSideProps = requireContent;
