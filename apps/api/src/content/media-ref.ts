const localName = /^(product-\d+\.webp|logo\.webp|fields\.webp)$/;
const mediaPath = /^\/api\/v1\/media\/[a-z0-9]+$/i;

// Include hidden products and legacy blocks: either can still reference a library file.
export function contentMediaIds(
  site: Record<string, unknown>,
  products: Record<string, unknown>[],
  blocks: Record<string, unknown>[],
) {
  const refs = [
    site.logo, site.heroImage, site.heroVideo, site.heroPoster,
    ...Object.values(site.copy ?? {}),
    ...products.flatMap(({ img, video }) => [img, video]),
    ...blocks.flatMap(({ image, video }) => [image, video]),
  ];
  const ids = new Set<string>();
  for (const ref of refs) {
    if (typeof ref === 'string' && mediaPath.test(ref)) ids.add(ref.slice('/api/v1/media/'.length));
  }
  return [...ids];
}

const publicPath = /^\/(product-\d+\.webp|logo\.webp|fields\.webp)$/;
const https = /^https:\/\/[^\s<>"']+$/i;
const dataImage = /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]{1,125000}$/;

const imageSlots = new Set([
  'shopTile',
  'doctorTile',
  'aboutTile',
  'doctor',
  'about',
  'doctorPage',
  'footer',
  'grove',
  'canopy',
  'sprig',
  'fern',
  'splitLeaf',
  'monstera',
]);

export function validPageImages(copy: unknown) {
  if (copy === undefined) return true;
  if (!copy || typeof copy !== 'object' || Array.isArray(copy)) return false;
  return Object.entries(copy).every(([key, value]) => {
    if (!key.startsWith('image:')) return true;
    if (!imageSlots.has(key.slice(6)) || typeof value !== 'string') return false;
    if (mediaPath.test(value)) return true;
    return value.length <= 1200 && value.startsWith('https://') && https.test(value) && URL.canParse(value);
  });
}

export function isImageRef(value: string) {
  return (
    localName.test(value) ||
    publicPath.test(value) ||
    mediaPath.test(value) ||
    (value.length <= 1200 && https.test(value)) ||
    dataImage.test(value)
  );
}

export function isVideoRef(value: string) {
  if (!value) return true;
  return mediaPath.test(value) || (value.length <= 1200 && https.test(value));
}

export function isHttpsOrEmpty(value: string) {
  return !value || (value.length <= 1200 && https.test(value));
}

export function publicMediaUrl(value: string) {
  if (!value) return '';
  if (localName.test(value)) return `/${value}`;
  return value;
}
