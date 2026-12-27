export type ServiceAction = '' | 'shop' | 'doctor';

export type StoredService = {
  id: string;
  title: string;
  body: string;
  details: string;
  image: string;
  video: string;
  action: ServiceAction;
  hidden: boolean;
};

const defaultServices: Array<Omit<StoredService, 'id' | 'video' | 'hidden'>> = [
  {
    title: 'خلط الأسمدة الزراعية',
    body: 'نخلط الأسمدة الزراعية بما يناسب احتياج التربة والمحصول، ضمن نشاط الشركة المرخّص في الخلط والتعبئة.',
    details:
      'الخلط بيتم حسب احتياج التربة والمحصول، مش بتركيبة واحدة لكل الحالات. بنراجع نوع الزراعة ومرحلة النمو قبل تجهيز الخلطة، وبعدين بتدخل التعبئة والتوزيع. لو محتاج تعرف أنسب خلطة لمحصولك، كلّم الشركة وحدد المساحة ونوع الأرض.',
    image: '/hero-wheat.webp',
    action: '',
  },
  {
    title: 'تعبئة الأسمدة والمخصبات',
    body: 'نعبّئ المنتجات بأحجام عملية للتوزيع والاستخدام الحقلي، مع بيانات واضحة على كل عبوة.',
    details:
      'التعبئة بتطلع بأحجام تناسب الموزّع والمزارع، مع اسم المركب وبياناته على العبوة. الهدف إن المنتج يوصل جاهز للاستخدام الحقلي من غير لبس في النوع أو الكمية. للكميات أو أحجام خاصة، تواصل مع الشركة قبل الطلب.',
    image: '/hero-harvest.webp',
    action: '',
  },
  {
    title: 'مخصبات التربة',
    body: 'مركبات لدعم خصوبة التربة وتغذية النبات، من الأحماض العضوية إلى المستخلصات والتغذية المعدنية.',
    details:
      'مخصبات التربة بتدعم خصوبة الأرض وتغذية الجذور، سواء كانت أحماض عضوية أو مستخلصات أو تغذية معدنية. الاختيار بيعتمد على حالة التربة والمحصول ومرحلة النمو. تقدر تشوف المركبات المتاحة في المتجر، أو تسأل الشركة عن الأنسب لأرضك.',
    image: '/fields.webp',
    action: '',
  },
  {
    title: 'المبيدات الزراعية',
    body: 'توفير المبيدات الزراعية ضمن نشاط الشركة المعلن في التجارة، إلى جانب الأسمدة والمخصبات.',
    details:
      'الشركة بتوفر المبيدات الزراعية ضمن نشاطها المعلن في التجارة، جنب الأسمدة والمخصبات. الاستخدام لازم يتبع تعليمات العبوة وإرشادات المختص، ومتخلطش مركبات من غير ما تتأكد إنها مناسبة للمحصول والحالة. للاستفسار عن المتاح، كلّم الشركة مباشرة.',
    image: '/hero-crops.webp',
    action: '',
  },
  {
    title: 'توريد المركبات الزراعية',
    body: 'اطلب مركبات التغذية من المتجر. بيتسجل الطلب الأول، وبعدين بتكمّل التواصل على واتساب.',
    details:
      'توريد المركبات بيبدأ من المتجر: تختار المنتج والكمية، ويتسجل الطلب في لوحة الإدارة، وبعدين بتفتح رسالة واتساب جاهزة. الطلب مش بيتأكد غير لما تبعت الرسالة. لو محتاج كمية أكبر أو توريد للموزّعين، استخدم بيانات التواصل في الصفحة.',
    image: '/hero-seedlings.webp',
    action: 'shop',
  },
  {
    title: 'تشخيص النبات',
    body: 'ارفع صورة ورقة النبات واحصل على تقدير أولي للحالة قبل اختيار برنامج التغذية.',
    details:
      'تشخيص النبات أداة على الموقع: بترفع صورة واضحة للورقة، والفحص بيتم على جهازك من غير رفع الصورة للخادم. النتيجة تقدير أولي حسب الحالات اللي اتدرّب عليها النموذج، ومش بديل عن المعاينة الحقلية. بعد النتيجة تقدر ترجع للمتجر أو تكلّم الشركة.',
    image: '/leaf-detail.webp',
    action: 'doctor',
  },
];

const idPattern = /^[a-z0-9-]{1,48}$/;
const actions = new Set<ServiceAction>(['', 'shop', 'doctor']);

function copyText(copy: Record<string, string>, key: string, fallback: string) {
  const value = copy[key];
  return typeof value === 'string' && value.trim() ? value : fallback;
}

export function fallbackServices(copy: Record<string, string> = {}): StoredService[] {
  return defaultServices.map((item, index) => {
    const n = index + 1;
    return {
      id: String(n),
      title: copyText(copy, `servicesItem${n}Title`, item.title),
      body: copyText(copy, `servicesItem${n}Body`, item.body),
      details: copyText(copy, `servicesItem${n}Details`, item.details),
      image: copyText(copy, `servicesItem${n}Image`, item.image),
      video: typeof copy[`servicesItem${n}Video`] === 'string' ? copy[`servicesItem${n}Video`] : '',
      action: item.action,
      hidden: false,
    };
  });
}

export function normalizeService(value: unknown): StoredService | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const id = typeof item.id === 'string' ? item.id.trim() : '';
  const title = typeof item.title === 'string' ? item.title.trim() : '';
  const body = typeof item.body === 'string' ? item.body.trim() : '';
  const details = typeof item.details === 'string' ? item.details.trim() : '';
  const image = typeof item.image === 'string' ? item.image.trim() : '';
  const video = typeof item.video === 'string' ? item.video.trim() : '';
  const action = item.action === 'shop' || item.action === 'doctor' ? item.action : '';
  if (!idPattern.test(id) || !title || title.length > 140 || !body || body.length > 600 || !details || details.length > 2200) {
    return null;
  }
  if (!image || image.length > 1200 || video.length > 1200) return null;
  return { id, title, body, details, image, video, action, hidden: Boolean(item.hidden) };
}

export function resolveServices(raw: unknown, copy: Record<string, string>): StoredService[] {
  if (!Array.isArray(raw)) return fallbackServices(copy);
  const ids = new Set<string>();
  const items: StoredService[] = [];
  for (const entry of raw) {
    const service = normalizeService(entry);
    if (!service || ids.has(service.id)) continue;
    ids.add(service.id);
    items.push(service);
  }
  return items;
}

export function validServices(raw: unknown) {
  if (raw === undefined) return true;
  if (!Array.isArray(raw) || raw.length > 40) return false;
  const ids = new Set<string>();
  for (const entry of raw) {
    const service = normalizeService(entry);
    if (!service || ids.has(service.id) || !actions.has(service.action)) return false;
    ids.add(service.id);
  }
  return true;
}
