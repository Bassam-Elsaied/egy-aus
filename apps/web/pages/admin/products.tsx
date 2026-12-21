import Head from 'next/head';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  PackageSearch,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ProductEditor } from '@/components/admin/product-editor';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { SiteImage } from '@/components/ui/site-image';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireContent } from '@/lib/admin-ssr';
import type { Product, Published } from '@/lib/types';
import { money } from '@/lib/utils';
import { useUnsavedWarning } from '@/lib/unsaved';
import styles from '@/styles/products.module.css';

const PAGE_SIZE = 8;
const filters = { all: 'الكل', visible: 'ظاهرة', hidden: 'مخفية' };

export default function AdminProducts({ user }: { user: { role: string } }) {
  const toast = useToast();
  const [data, setData] = useState<Published | null>(null);
  const [query, setQuery] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Product | 'new' | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  useUnsavedWarning(dirty);

  function load() {
    setError('');
    adminFetch('/api/v1/admin/content')
      .then(setData)
      .catch((err) => setError(err.message));
  }

  useEffect(load, []);

  const all = data?.content.products ?? [];
  const categories = [...new Set(all.map((product) => product.category))];
  const search = query.trim().toLowerCase();
  const matches = all.filter(
    (product) =>
      (!category || product.category === category) &&
      `${product.name} ${product.en} ${product.category}`.toLowerCase().includes(search),
  );
  const hidden = matches.filter((product) => product.hidden).length;
  const counts = { all: matches.length, visible: matches.length - hidden, hidden };
  const products = matches.filter(
    (product) => visibility === 'all' || Boolean(product.hidden) === (visibility === 'hidden'),
  );
  const pages = Math.max(1, Math.ceil(products.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = products.slice(start, start + PAGE_SIZE);

  function resetFilters() {
    setQuery('');
    setVisibility('all');
    setCategory('');
    setPage(1);
  }

  function closeEditor() {
    setEditing(null);
    setDirty(false);
    setError('');
  }

  async function save(nextProducts: Product[], message: string) {
    if (!data || saving) return;
    setSaving(true);
    setError('');
    const content = { ...data.content, products: nextProducts };
    try {
      const result = await adminFetch('/api/v1/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ revision: data.revision, content }),
      });
      setData({ revision: result.revision, content });
      if (editing === 'new') {
        resetFilters();
        setPage(Math.ceil(nextProducts.length / PAGE_SIZE));
      } else if (category && !nextProducts.some((product) => product.category === category)) {
        setCategory('');
        setPage(1);
      } else {
        setPage(currentPage);
      }
      closeEditor();
      toast.push(message);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذر الحفظ.';
      if (editing) setError(message);
      else toast.push(message, 'error');
    } finally {
      setSaving(false);
      setPendingDelete(null);
    }
  }

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>المنتجات</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="flex items-center justify-between gap-3">
        <h1>المنتجات</h1>
        <Button type="button" disabled={!data || saving} aria-haspopup="dialog" onClick={() => setEditing('new')}>
          <Plus size={18} /> إضافة منتج
        </Button>
      </div>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="حالة الظهور">
          {Object.entries(filters).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={visibility === key}
              onClick={() => {
                setVisibility(key);
                setPage(1);
              }}
            >
              {label} <span>{counts[key as keyof typeof counts]}</span>
            </button>
          ))}
        </div>
        <label className={styles.search}>
          <Search size={17} />
          <input
            type="search"
            aria-label="بحث في المنتجات"
            placeholder="ابحث بالاسم أو التصنيف"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <label className={styles.category}>
          <select
            aria-label="التصنيف"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value);
              setPage(1);
            }}
          >
            <option value="">كل التصنيفات</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <ChevronDown size={16} />
        </label>
      </div>
      {!data &&
        (error ? (
          <div className={styles.empty} role="alert">
            {error}
            <Button variant="secondary" onClick={load}>
              إعادة المحاولة
            </Button>
          </div>
        ) : (
          <Skeleton className="h-60" />
        ))}
      {data && !products.length && (
        <div className={styles.empty} role="status">
          <PackageSearch size={34} />
          {all.length ? 'لا توجد منتجات مطابقة.' : 'لا توجد منتجات حتى الآن.'}
          {all.length > 0 && (
            <Button variant="secondary" onClick={resetFilters}>
              مسح الفلاتر
            </Button>
          )}
        </div>
      )}
      {products.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.products} data-products aria-label="المنتجات" aria-busy={saving}>
            <thead>
              <tr>
                <th colSpan={2}>المنتج</th>
                <th>التصنيف</th>
                <th>السعر</th>
                <th>الحالة</th>
                <th className="text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((product) => (
                <tr key={product.id}>
                  <td>
                    <SiteImage
                      src={product.img}
                      alt={product.imageAlt || product.name}
                      width={56}
                      height={56}
                      className={styles.thumbnail}
                    />
                  </td>
                  <td>
                    <strong>{product.name}</strong>
                    {product.en && (
                      <small dir="ltr" className="block text-right font-medium text-muted">
                        {product.en}
                      </small>
                    )}
                    {!product.description && <small className={styles.missing}>بدون وصف</small>}
                  </td>
                  <td>{product.category}</td>
                  <td className="font-bold">{money(product.price)}</td>
                  <td>
                    <span className={styles.status} data-hidden={Boolean(product.hidden)}>
                      {product.hidden ? 'مخفي' : 'ظاهر'}
                    </span>
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        disabled={saving}
                        aria-haspopup="dialog"
                        onClick={() => setEditing(product)}
                      >
                        <Pencil size={15} /> تعديل
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        title={product.hidden ? 'إظهار في المتجر' : 'إخفاء من المتجر'}
                        aria-label={`${product.hidden ? 'إظهار' : 'إخفاء'} ${product.name}`}
                        onClick={() =>
                          save(
                            all.map((item) => (item.id === product.id ? { ...item, hidden: !item.hidden } : item)),
                            product.hidden ? 'تم إظهار المنتج في المتجر.' : 'تم إخفاء المنتج من المتجر.',
                          )
                        }
                      >
                        {product.hidden ? <Eye size={17} /> : <EyeOff size={17} />}
                        <span>{product.hidden ? 'إظهار' : 'إخفاء'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        title="حذف المنتج"
                        aria-label={`حذف ${product.name}`}
                        aria-haspopup="dialog"
                        className="text-[#7a2e24]"
                        onClick={() => setPendingDelete(product)}
                      >
                        <Trash2 size={16} /> <span>حذف</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {pages > 1 && (
            <div className={styles.pagination}>
              <Button variant="secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                <ChevronRight size={16} /> السابق
              </Button>
              <span aria-live="polite">
                {currentPage} من {pages}
              </span>
              <Button variant="secondary" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>
                التالي <ChevronLeft size={16} />
              </Button>
            </div>
          )}
        </div>
      )}
      {editing && data && (
        <ProductEditor
          product={editing === 'new' ? undefined : editing}
          brand={data.content.brand}
          categories={categories}
          saving={saving}
          error={error}
          dirty={dirty}
          onDirty={() => setDirty(true)}
          onClose={closeEditor}
          onSave={(next) =>
            editing === 'new'
              ? save([...all, next], 'تمت إضافة المنتج.')
              : save(
                  all.map((item) => (item.id === next.id ? next : item)),
                  'تم حفظ التعديلات.',
                )
          }
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="حذف المنتج"
        description={`سيتم حذف «${pendingDelete?.name}» من المتجر فورًا. لا يمكن التراجع عن الحذف.`}
        confirmLabel={saving ? 'جاري الحذف…' : 'حذف'}
        onOpenChange={(open) => {
          if (!open && !saving) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete)
            void save(
              all.filter((product) => product.id !== pendingDelete.id),
              'تم حذف المنتج.',
            );
        }}
      />
    </AdminShell>
  );
}

export const getServerSideProps = requireContent;
