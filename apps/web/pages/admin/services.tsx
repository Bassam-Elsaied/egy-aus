import Head from 'next/head';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Handshake,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ServiceEditor } from '@/components/admin/service-editor';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { SiteImage } from '@/components/ui/site-image';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireContent } from '@/lib/admin-ssr';
import { listedServices } from '@/lib/section-copy';
import type { Published, Service } from '@/lib/types';
import { useUnsavedWarning } from '@/lib/unsaved';
import styles from '@/styles/products.module.css';

const PAGE_SIZE = 8;
const filters = { all: 'الكل', visible: 'ظاهرة', hidden: 'مخفية' };

export default function AdminServices({ user }: { user: { role: string } }) {
  const toast = useToast();
  const [data, setData] = useState<Published | null>(null);
  const [query, setQuery] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Service | 'new' | null>(null);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Service | null>(null);
  useUnsavedWarning(dirty);

  function load() {
    setError('');
    adminFetch('/api/v1/admin/content')
      .then(setData)
      .catch((err) => setError(err.message));
  }

  useEffect(load, []);

  const all = data ? listedServices(data.content, true) : [];
  const search = query.trim().toLowerCase();
  const matches = all.filter((service) => `${service.title} ${service.body}`.toLowerCase().includes(search));
  const hidden = matches.filter((service) => service.hidden).length;
  const counts = { all: matches.length, visible: matches.length - hidden, hidden };
  const services = matches.filter(
    (service) => visibility === 'all' || Boolean(service.hidden) === (visibility === 'hidden'),
  );
  const pages = Math.max(1, Math.ceil(services.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = services.slice(start, start + PAGE_SIZE);

  function closeEditor() {
    setEditing(null);
    setDirty(false);
    setError('');
  }

  async function save(nextServices: Service[], message: string) {
    if (!data || saving) return;
    setSaving(true);
    setError('');
    const content = { ...data.content, services: nextServices };
    try {
      const result = await adminFetch('/api/v1/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ revision: data.revision, content }),
      });
      setData({ revision: result.revision, content });
      if (editing === 'new') {
        setQuery('');
        setVisibility('all');
        setPage(Math.ceil(nextServices.length / PAGE_SIZE));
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

  function move(id: string, direction: -1 | 1) {
    const index = all.findIndex((service) => service.id === id);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= all.length) return;
    const ordered = [...all];
    [ordered[index], ordered[next]] = [ordered[next], ordered[index]];
    void save(ordered, 'اتحدّث ترتيب الخدمات.');
  }

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>الخدمات</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="flex items-center justify-between gap-3">
        <h1>الخدمات</h1>
        <Button type="button" disabled={!data || saving} aria-haspopup="dialog" onClick={() => setEditing('new')}>
          <Plus size={18} /> إضافة خدمة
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
            aria-label="بحث في الخدمات"
            placeholder="ابحث باسم الخدمة"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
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
      {data && !services.length && (
        <div className={styles.empty} role="status">
          <Handshake size={34} />
          {all.length ? 'لا توجد خدمات مطابقة.' : 'لا توجد خدمات حتى الآن.'}
          {all.length > 0 && (
            <Button
              variant="secondary"
              onClick={() => {
                setQuery('');
                setVisibility('all');
                setPage(1);
              }}
            >
              مسح الفلاتر
            </Button>
          )}
        </div>
      )}
      {services.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.products} data-products aria-label="الخدمات" aria-busy={saving}>
            <thead>
              <tr>
                <th colSpan={2}>الخدمة</th>
                <th>الترتيب</th>
                <th>الحالة</th>
                <th className="text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((service) => {
                const index = all.findIndex((item) => item.id === service.id);
                return (
                  <tr key={service.id}>
                    <td>
                      <SiteImage
                        src={service.image}
                        alt={service.title}
                        width={56}
                        height={56}
                        className={styles.thumbnail}
                      />
                    </td>
                    <td>
                      <strong>{service.title}</strong>
                      <small className="mt-1 block font-medium text-muted">{service.body}</small>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          disabled={saving || index <= 0}
                          aria-label={`رفع ${service.title}`}
                          onClick={() => move(service.id, -1)}
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          type="button"
                          disabled={saving || index === all.length - 1}
                          aria-label={`خفض ${service.title}`}
                          onClick={() => move(service.id, 1)}
                        >
                          <ChevronDown size={16} />
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className={styles.status} data-hidden={Boolean(service.hidden)}>
                        {service.hidden ? 'مخفية' : 'ظاهرة'}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          disabled={saving}
                          aria-haspopup="dialog"
                          onClick={() => setEditing(service)}
                        >
                          <Pencil size={15} /> تعديل
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          title={service.hidden ? 'إظهار في الموقع' : 'إخفاء من الموقع'}
                          aria-label={`${service.hidden ? 'إظهار' : 'إخفاء'} ${service.title}`}
                          onClick={() =>
                            save(
                              all.map((item) => (item.id === service.id ? { ...item, hidden: !item.hidden } : item)),
                              service.hidden ? 'تم إظهار الخدمة في الموقع.' : 'تم إخفاء الخدمة من الموقع.',
                            )
                          }
                        >
                          {service.hidden ? <Eye size={17} /> : <EyeOff size={17} />}
                          <span>{service.hidden ? 'إظهار' : 'إخفاء'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          title="حذف الخدمة"
                          aria-label={`حذف ${service.title}`}
                          aria-haspopup="dialog"
                          className="text-[#7a2e24]"
                          onClick={() => setPendingDelete(service)}
                        >
                          <Trash2 size={16} /> <span>حذف</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {pages > 1 && (
            <div className={styles.pagination}>
              <Button variant="secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                السابق
              </Button>
              <span aria-live="polite">
                {currentPage} من {pages}
              </span>
              <Button variant="secondary" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>
                التالي
              </Button>
            </div>
          )}
        </div>
      )}
      {editing && data && (
        <ServiceEditor
          service={editing === 'new' ? undefined : editing}
          saving={saving}
          error={error}
          dirty={dirty}
          onDirty={() => setDirty(true)}
          onClose={closeEditor}
          onSave={(next) =>
            editing === 'new'
              ? save([...all, next], 'تمت إضافة الخدمة.')
              : save(
                  all.map((item) => (item.id === next.id ? next : item)),
                  'تم حفظ التعديلات.',
                )
          }
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="حذف الخدمة"
        description={`سيتم حذف «${pendingDelete?.title}» من الموقع فورًا. لا يمكن التراجع عن الحذف.`}
        confirmLabel={saving ? 'جاري الحذف…' : 'حذف'}
        onOpenChange={(open) => {
          if (!open && !saving) setPendingDelete(null);
        }}
        onConfirm={() => {
          if (pendingDelete) void save(all.filter((service) => service.id !== pendingDelete.id), 'تم حذف الخدمة.');
        }}
      />
    </AdminShell>
  );
}

export const getServerSideProps = requireContent;
