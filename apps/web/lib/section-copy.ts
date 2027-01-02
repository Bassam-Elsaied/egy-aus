import type { Service, SiteContent } from './types';
import { mediaSrc } from './utils';

const serviceDefaults = [
  {
    id: '1',
    title: 'خلط الأسمدة الزراعية',
    body: 'نخلط الأسمدة الزراعية بما يناسب احتياج التربة والمحصول، ضمن نشاط الشركة المرخّص في الخلط والتعبئة.',
    details:
      'الخلط بيتم حسب احتياج التربة والمحصول، مش بتركيبة واحدة لكل الحالات. بنراجع نوع الزراعة ومرحلة النمو قبل تجهيز الخلطة، وبعدين بتدخل التعبئة والتوزيع. لو محتاج تعرف أنسب خلطة لمحصولك، كلّم الشركة وحدد المساحة ونوع الأرض.',
    image: '/hero-wheat.webp',
  },
  {
    id: '2',
    title: 'تعبئة الأسمدة والمخصبات',
    body: 'نعبّئ المنتجات بأحجام عملية للتوزيع والاستخدام الحقلي، مع بيانات واضحة على كل عبوة.',
    details:
      'التعبئة بتطلع بأحجام تناسب الموزّع والمزارع، مع اسم المركب وبياناته على العبوة. الهدف إن المنتج يوصل جاهز للاستخدام الحقلي من غير لبس في النوع أو الكمية. للكميات أو أحجام خاصة، تواصل مع الشركة قبل الطلب.',
    image: '/hero-harvest.webp',
  },
  {
    id: '3',
    title: 'مخصبات التربة',
    body: 'مركبات لدعم خصوبة التربة وتغذية النبات، من الأحماض العضوية إلى المستخلصات والتغذية المعدنية.',
    details:
      'مخصبات التربة بتدعم خصوبة الأرض وتغذية الجذور، سواء كانت أحماض عضوية أو مستخلصات أو تغذية معدنية. الاختيار بيعتمد على حالة التربة والمحصول ومرحلة النمو. تقدر تشوف المركبات المتاحة في المتجر، أو تسأل الشركة عن الأنسب لأرضك.',
    image: '/fields.webp',
  },
  {
    id: '4',
    title: 'المبيدات الزراعية',
    body: 'توفير المبيدات الزراعية ضمن نشاط الشركة المعلن في التجارة، إلى جانب الأسمدة والمخصبات.',
    details:
      'الشركة بتوفر المبيدات الزراعية ضمن نشاطها المعلن في التجارة، جنب الأسمدة والمخصبات. الاستخدام لازم يتبع تعليمات العبوة وإرشادات المختص، ومتخلطش مركبات من غير ما تتأكد إنها مناسبة للمحصول والحالة. للاستفسار عن المتاح، كلّم الشركة مباشرة.',
    image: '/hero-crops.webp',
  },
  {
    id: '5',
    title: 'توريد المركبات الزراعية',
    body: 'اطلب مركبات التغذية من المتجر. بيتسجل الطلب الأول، وبعدين بتكمّل التواصل على واتساب.',
    details:
      'توريد المركبات بيبدأ من المتجر: تختار المنتج والكمية، ويتسجل الطلب في لوحة الإدارة، وبعدين بتفتح رسالة واتساب جاهزة. الطلب مش بيتأكد غير لما تبعت الرسالة. لو محتاج كمية أكبر أو توريد للموزّعين، استخدم بيانات التواصل في الصفحة.',
    image: '/hero-seedlings.webp',
    href: 'shop' as const,
  },
  {
    id: '6',
    title: 'تشخيص النبات',
    body: 'ارفع صورة ورقة النبات واحصل على تقدير أولي للحالة قبل اختيار برنامج التغذية.',
    details:
      'تشخيص النبات أداة على الموقع: بترفع صورة واضحة للورقة، والفحص بيتم على جهازك من غير رفع الصورة للخادم. النتيجة تقدير أولي حسب الحالات اللي اتدرّب عليها النموذج، ومش بديل عن المعاينة الحقلية. بعد النتيجة تقدر ترجع للمتجر أو تكلّم الشركة.',
    image: '/leaf-detail.webp',
    href: 'doctor' as const,
  },
];

function fallbackServices(content: SiteContent): Service[] {
  return serviceDefaults.map((item, index) => {
    const n = index + 1;
    return {
      id: item.id,
      title: content.copy[`servicesItem${n}Title`] || item.title,
      body: content.copy[`servicesItem${n}Body`] || item.body,
      details: content.copy[`servicesItem${n}Details`] || item.details,
      image: content.copy[`servicesItem${n}Image`] || item.image,
      video: content.copy[`servicesItem${n}Video`] || '',
      action: item.href === 'shop' || item.href === 'doctor' ? item.href : '',
      hidden: false,
    };
  });
}

export function listedServices(content: SiteContent, includeHidden = false) {
  const source = Array.isArray(content.services) ? content.services : fallbackServices(content);
  return includeHidden ? source : source.filter((item) => !item.hidden);
}

// Older sites inherit section labels until an editor overrides them.
export function sectionCopy({ copy, shopTitle, aboutTitle }: SiteContent) {
  return {
    showEntrance: copy.showEntrance !== 'false',
    shopTileTitle: copy.shopTileTitle || shopTitle,
    doctorTileTitle: copy.doctorTileTitle || copy.navDoctor,
    aboutTileTitle: copy.aboutTileTitle || aboutTitle,
    galleryTitle: copy.galleryTitle || 'جالري',
    galleryMore: copy.galleryMore || 'عرض المزيد',
    developerCredit: copy.developerCredit || 'تم تطوير الموقع بواسطة ENS',
    backTop: copy.backTop || 'أعلى الصفحة',
    showAllProducts: copy.showAllProducts || 'عرض كل المركبات',
    navServices: copy.navServices || 'الخدمات',
    navConsult: copy.navConsult || 'الاستشارة',
    servicesEyebrow: copy.servicesEyebrow || 'خدماتنا',
    servicesMore: copy.servicesMore || 'عرض المزيد',
    serviceDetails: copy.serviceDetails || 'تفاصيل الخدمة',
    servicesRelated: copy.servicesRelated || 'خدمات تانية',
    servicesContactTitle: copy.servicesContactTitle || 'محتاج تعرف أنسب خدمة لمحصولك؟',
    servicesContactBody: copy.servicesContactBody || 'كلّمنا ونحدد معاك الاحتياج، من الخلط والتعبئة لحد توريد المركبات.',
    servicesShopLink: copy.servicesShopLink || 'تصفّح المركبات',
    servicesDoctorLink: copy.servicesDoctorLink || 'ابدأ تشخيص النبات',
  };
}

export function servicesPage(content: SiteContent) {
  const labels = sectionCopy(content);
  return {
    title: content.servicesTitle || 'خدمات تغذية النبات من الخلط للتوريد',
    intro:
      content.servicesIntro ||
      'خلط وتعبئة الأسمدة ومخصبات التربة والمبيدات الزراعية، مع توريد المركبات وتشخيص النبات.',
    button: labels.servicesMore,
    eyebrow: labels.servicesEyebrow,
    nav: labels.navServices,
    contactTitle: labels.servicesContactTitle,
    contactBody: labels.servicesContactBody,
    shopLink: labels.servicesShopLink,
    doctorLink: labels.servicesDoctorLink,
    detailsLabel: labels.serviceDetails,
    relatedTitle: labels.servicesRelated,
    show: content.showServices !== false,
    items: listedServices(content).map((item) => {
      const href =
        item.action === 'shop' ? (content.showShop ? '/#shop' : undefined) : item.action === 'doctor' ? (content.showDoctor ? '/plant-doctor' : undefined) : undefined;
      const link = item.action === 'shop' ? labels.servicesShopLink : item.action === 'doctor' ? labels.servicesDoctorLink : undefined;
      return {
        id: item.id,
        title: item.title,
        body: item.body,
        details: item.details,
        image: mediaSrc(item.image || '/fields.webp'),
        video: mediaSrc(item.video || ''),
        href,
        link,
      };
    }),
  };
}

export function findService(content: SiteContent, id: string) {
  return servicesPage(content).items.find((item) => item.id === id) ?? null;
}
