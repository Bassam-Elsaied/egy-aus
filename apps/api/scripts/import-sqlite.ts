import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type LegacyProduct = {
  id: string;
  name: string;
  en: string;
  category: string;
  img: string;
  price: number;
  description: string;
  hidden: boolean;
};

export type LegacyBlock = {
  title: string;
  body: string;
  url: string;
  link: string;
};

export type LegacyContent = {
  brand: string;
  tagline: string;
  logo: string;
  headline: string;
  accent: string;
  intro: string;
  heroImage: string;
  heroButton: string;
  shopTitle: string;
  aboutTitle: string;
  about: string;
  phone: string;
  email: string;
  address: string;
  doctorTitle: string;
  doctorIntro: string;
  doctorButton: string;
  careersTitle?: string;
  careersIntro?: string;
  careersButton?: string;
  servicesTitle?: string;
  servicesIntro?: string;
  servicesButton?: string;
  consultTitle?: string;
  consultIntro?: string;
  consultButton?: string;
  footer: string;
  showShop: boolean;
  showAbout: boolean;
  showDoctor: boolean;
  showCareers?: boolean;
  showServices?: boolean;
  showConsult?: boolean;
  tool?: string;
  blocks: LegacyBlock[];
  products: LegacyProduct[];
};

export type ImportSnapshot = {
  revision: number;
  content: LegacyContent;
  sourcePath: string;
};

const requiredStrings = [
  'brand',
  'tagline',
  'logo',
  'headline',
  'accent',
  'intro',
  'heroImage',
  'heroButton',
  'shopTitle',
  'aboutTitle',
  'about',
  'phone',
  'email',
  'address',
  'doctorTitle',
  'doctorIntro',
  'doctorButton',
  'footer',
] as const;

function sha256(file: string) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

function localAssetName(value: string) {
  if (/^(product-\d+\.webp|logo\.webp|fields\.webp)$/.test(value)) return value;
  return null;
}

export function readLegacySnapshot(sqlitePath: string): ImportSnapshot {
  if (!existsSync(sqlitePath)) throw new Error(`SQLite backup not found: ${sqlitePath}`);
  const db = new DatabaseSync(sqlitePath, { readOnly: true });
  try {
    const integrity = db.prepare('PRAGMA integrity_check').get() as { integrity_check: string };
    if (integrity.integrity_check !== 'ok') {
      throw new Error(`SQLite integrity check failed: ${integrity.integrity_check}`);
    }
    const row = db.prepare('SELECT revision, content FROM site_content WHERE id = 1').get() as
      | { revision: number; content: string }
      | undefined;
    if (!row) throw new Error('site_content row is missing');
    const parsed = JSON.parse(row.content) as LegacyContent;
    return { revision: row.revision, content: normalizeLegacy(parsed), sourcePath: sqlitePath };
  } finally {
    db.close();
  }
}

export function normalizeLegacy(value: LegacyContent): LegacyContent {
  if (!value || !Array.isArray(value.products) || !Array.isArray(value.blocks)) {
    throw new Error('Legacy content is missing products or blocks');
  }
  for (const key of requiredStrings) {
    if (typeof value[key] !== 'string') throw new Error(`Missing string field: ${key}`);
  }
  for (const key of ['showShop', 'showAbout', 'showDoctor'] as const) {
    if (typeof value[key] !== 'boolean') throw new Error(`Missing boolean field: ${key}`);
  }
  const ids = new Set<string>();
  const products = value.products.map((product, index) => {
    if (!product || typeof product.id !== 'string' || !/^[a-z0-9-]{1,48}$/.test(product.id)) {
      throw new Error(`Invalid product id at index ${index}`);
    }
    if (ids.has(product.id)) throw new Error(`Duplicate product id: ${product.id}`);
    ids.add(product.id);
    if (typeof product.name !== 'string' || typeof product.en !== 'string' || typeof product.category !== 'string') {
      throw new Error(`Product ${product.id} is missing names or category`);
    }
    if (typeof product.img !== 'string' || !Number.isFinite(product.price)) {
      throw new Error(`Product ${product.id} is missing image or price`);
    }
    return {
      id: product.id,
      name: product.name,
      en: product.en,
      category: product.category,
      img: product.img,
      price: product.price,
      description: typeof product.description === 'string' ? product.description : '',
      hidden: Boolean(product.hidden),
    };
  });
  const blocks = value.blocks.map((block, index) => {
    if (!block || typeof block.title !== 'string' || typeof block.body !== 'string') {
      throw new Error(`Invalid block at index ${index}`);
    }
    return {
      title: block.title,
      body: block.body,
      url: typeof block.url === 'string' ? block.url : '',
      link: typeof block.link === 'string' ? block.link : '',
    };
  });
  return { ...value, products, blocks };
}

export function reconcileMedia(content: LegacyContent, mediaDir: string) {
  const missing: string[] = [];
  const referenced = new Set<string>();
  const consider = (value: string) => {
    const name = localAssetName(value);
    if (!name) return;
    referenced.add(name);
    const file = path.join(mediaDir, name);
    if (!existsSync(file) || !statSync(file).isFile()) missing.push(name);
  };
  consider(content.logo);
  consider(content.heroImage);
  for (const product of content.products) consider(product.img);
  if (missing.length) throw new Error(`Missing media assets: ${missing.join(', ')}`);
  return [...referenced].sort().map((name) => ({
    name,
    bytes: statSync(path.join(mediaDir, name)).size,
    sha256: sha256(path.join(mediaDir, name)),
  }));
}

export function dryRunReport(snapshot: ImportSnapshot, mediaDir: string) {
  const media = reconcileMedia(snapshot.content, mediaDir);
  return {
    mode: 'dry-run',
    sourcePath: snapshot.sourcePath,
    revision: snapshot.revision,
    productCount: snapshot.content.products.length,
    productIds: snapshot.content.products.map((product) => product.id),
    hiddenCount: snapshot.content.products.filter((product) => product.hidden).length,
    describedCount: snapshot.content.products.filter((product) => product.description.trim()).length,
    blockCount: snapshot.content.blocks.length,
    prices: snapshot.content.products.map((product) => ({ id: product.id, price: product.price })),
    images: snapshot.content.products.map((product) => ({ id: product.id, img: product.img })),
    visibility: snapshot.content.products.map((product) => ({ id: product.id, hidden: product.hidden })),
    descriptions: snapshot.content.products.map((product) => ({
      id: product.id,
      description: product.description,
    })),
    media,
  };
}

function arg(name: string) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

async function main() {
  const sqlitePath = arg('--sqlite') || process.env.SQLITE_BACKUP_PATH;
  const mediaDir = arg('--media') || process.env.MEDIA_SOURCE_DIR;
  const apply = process.argv.includes('--apply');
  if (!sqlitePath || !mediaDir) {
    throw new Error('Usage: import-sqlite --sqlite <backup.sqlite> --media <dir> [--apply]');
  }
  const snapshot = readLegacySnapshot(path.resolve(sqlitePath));
  const report = dryRunReport(snapshot, path.resolve(mediaDir));
  if (!apply) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  const { applyImport } = await import('./apply-import');
  const result = await applyImport(snapshot);
  console.log(JSON.stringify({ ...report, mode: 'apply', result }, null, 2));
}

if (process.argv.includes('--sqlite') || process.argv.includes('--apply')) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
