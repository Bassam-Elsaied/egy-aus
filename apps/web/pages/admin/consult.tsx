import Head from 'next/head';
import { GetServerSideProps } from 'next';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowUpLeft,
  ChevronDown,
  Eye,
  EyeOff,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { ConsultEditor } from '@/components/admin/consult-editor';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireAdmin } from '@/lib/admin-ssr';
import { cairo } from '@/lib/fonts';
import { useUnsavedWarning } from '@/lib/unsaved';
import type { ConsultCategory, ConsultExpert, ConsultPackage, ConsultRequest, ConsultStatus } from '@/lib/types';
import orderStyles from '@/styles/orders.module.css';
import requestStyles from '@/styles/consult-admin.module.css';
import styles from '@/styles/jobs.module.css';

type Tab = 'categories' | 'packages' | 'experts' | 'requests';
type CatalogItem = ConsultCategory | ConsultPackage | ConsultExpert;

const labels: Record<ConsultStatus, string> = {
  NEW: 'جديد',
  CONFIRMED: 'مؤكد',
  COMPLETED: 'مكتمل',
  CANCELLED: 'ملغي',
};
const statuses = Object.keys(labels) as ConsultStatus[];
const date = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
const money = (value: number) => `${new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 }).format(value)} ج.م.`;

function itemTitle(item: CatalogItem) {
  return 'name' in item ? item.name : item.title;
}

export default function AdminConsult({ user, initialTab }: { user: { role: string }; initialTab: Tab }) {
  const toast = useToast();
  const canEdit = user.role !== 'ORDER_MANAGER';
  const canManageRequests = user.role !== 'CONTENT_EDITOR';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [showConsult, setShowConsult] = useState(true);
  const [categories, setCategories] = useState<ConsultCategory[] | null>(null);
  const [packages, setPackages] = useState<ConsultPackage[] | null>(null);
  const [experts, setExperts] = useState<ConsultExpert[] | null>(null);
  const [requests, setRequests] = useState<ConsultRequest[] | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | ConsultStatus>('all');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<{ kind: 'category' | 'package' | 'expert'; item?: CatalogItem } | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ kind: Tab; item: CatalogItem | ConsultRequest } | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const selected = requests?.find((item) => item.id === selectedId);
  useUnsavedWarning(dirty);

  async function load(signal?: AbortSignal) {
    setError('');
    try {
      const data: {
        showConsult: boolean;
        categories: ConsultCategory[];
        packages: ConsultPackage[];
        experts: ConsultExpert[];
        requests: ConsultRequest[];
      } = await adminFetch('/api/v1/admin/consult', { signal });
      if (signal?.aborted) return;
      setShowConsult(data.showConsult);
      setCategories(data.categories);
      setPackages(data.packages);
      setExperts(data.experts);
      setRequests(data.requests);
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات الاستشارة.');
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  async function togglePage(next: boolean) {
    setSaving(true);
    try {
      const result: { showConsult: boolean } = await adminFetch('/api/v1/admin/consult', {
        method: 'PATCH',
        body: JSON.stringify({ showConsult: next }),
      });
      setShowConsult(result.showConsult);
      toast.push(result.showConsult ? 'صفحة الاستشارة ظاهرة في الموقع.' : 'تم إخفاء صفحة الاستشارة من الموقع.');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الصفحة.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function saveItem(payload: Record<string, unknown>) {
    if (!editing) return;
    setSaving(true);
    setError('');
    const path =
      editing.kind === 'category' ? 'categories' : editing.kind === 'package' ? 'packages' : 'experts';
    try {
      const saved = editing.item
        ? await adminFetch(`/api/v1/admin/consult/${path}/${editing.item.id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : await adminFetch(`/api/v1/admin/consult/${path}`, { method: 'POST', body: JSON.stringify(payload) });
      if (editing.kind === 'category') {
        setCategories((current) => {
          const list = current ?? [];
          return editing.item ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
        });
      } else if (editing.kind === 'package') {
        setPackages((current) => {
          const list = current ?? [];
          return editing.item ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
        });
      } else {
        setExperts((current) => {
          const list = current ?? [];
          return editing.item ? list.map((item) => (item.id === saved.id ? saved : item)) : [...list, saved];
        });
      }
      setEditing(null);
      setDirty(false);
      toast.push(editing.item ? 'تم حفظ التعديل.' : 'تمت الإضافة.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleHidden(kind: 'categories' | 'packages' | 'experts', item: CatalogItem) {
    setSaving(true);
    try {
      const saved = await adminFetch(`/api/v1/admin/consult/${kind}/${item.id}/hidden`, {
        method: 'PATCH',
        body: JSON.stringify({ hidden: !item.hidden }),
      });
      if (kind === 'categories') setCategories((current) => current?.map((row) => (row.id === saved.id ? saved : row)) ?? null);
      if (kind === 'packages') setPackages((current) => current?.map((row) => (row.id === saved.id ? saved : row)) ?? null);
      if (kind === 'experts') setExperts((current) => current?.map((row) => (row.id === saved.id ? saved : row)) ?? null);
      toast.push(saved.hidden ? 'العنصر مخفي من الصفحة.' : 'العنصر ظاهر في الصفحة.');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الظهور.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function updateRequest(item: ConsultRequest, next: string) {
    if (next === item.status) return;
    setSaving(true);
    try {
      const updated: ConsultRequest = await adminFetch(`/api/v1/admin/consult/requests/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setRequests((current) => current?.map((row) => (row.id === updated.id ? updated : row)) ?? null);
      toast.push(`اتحدثت حالة الطلب إلى «${labels[updated.status]}».`);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الحالة.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setSaving(true);
    try {
      if (pendingDelete.kind === 'requests') {
        await adminFetch(`/api/v1/admin/consult/requests/${pendingDelete.item.id}`, { method: 'DELETE' });
        setRequests((current) => current?.filter((item) => item.id !== pendingDelete.item.id) ?? null);
        if (selectedId === pendingDelete.item.id) setSelectedId('');
        toast.push('تم حذف طلب الاستشارة.');
      } else {
        await adminFetch(`/api/v1/admin/consult/${pendingDelete.kind}/${pendingDelete.item.id}`, { method: 'DELETE' });
        if (pendingDelete.kind === 'categories') setCategories((current) => current?.filter((item) => item.id !== pendingDelete.item.id) ?? null);
        if (pendingDelete.kind === 'packages') setPackages((current) => current?.filter((item) => item.id !== pendingDelete.item.id) ?? null);
        if (pendingDelete.kind === 'experts') setExperts((current) => current?.filter((item) => item.id !== pendingDelete.item.id) ?? null);
        toast.push('تم الحذف.');
      }
      setPendingDelete(null);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر الحذف.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const search = query.trim().toLowerCase();
  const catalogRows =
    tab === 'categories' ? categories : tab === 'packages' ? packages : tab === 'experts' ? experts : null;
  const visibleCatalog = (catalogRows ?? []).filter((item) => itemTitle(item).toLowerCase().includes(search));
  const requestRows = (requests ?? []).filter(
    (item) =>
      `${item.customerName} ${item.phone} ${item.number} ${item.packageTitle} ${item.categoryTitle}`.toLowerCase().includes(search) &&
      (status === 'all' || item.status === status),
  );
  const newRequests = (requests ?? []).filter((item) => item.status === 'NEW').length;
  const loading = categories === null;

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>الاستشارة</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className={styles.heading}>
        <h1>الاستشارة</h1>
        <div className={styles.tools}>
          {showConsult && (
            <a className={styles.preview} href="/consult" target="_blank" rel="noopener noreferrer">
              عرض الصفحة <ArrowUpLeft size={16} />
            </a>
          )}
          {canEdit && (
            <Switch label="إظهار الصفحة" checked={showConsult} onCheckedChange={(checked) => void togglePage(checked)} />
          )}
          <Button type="button" variant="secondary" disabled={saving} onClick={() => void load()}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> تحديث
          </Button>
          {canEdit && tab !== 'requests' && (
            <Button
              type="button"
              disabled={loading || saving}
              onClick={() =>
                setEditing({ kind: tab === 'categories' ? 'category' : tab === 'packages' ? 'package' : 'expert' })
              }
            >
              <Plus size={18} /> إضافة
            </Button>
          )}
        </div>
      </div>
      {!showConsult && (
        <div className={styles.warning}>
          <div>
            <strong>صفحة الاستشارة مخفية عن الزوار</strong>
            <p>الرابط مش ظاهر في الموقع لحد ما تفعّل الإظهار.</p>
          </div>
        </div>
      )}
      <div className={styles.sections} role="tablist" aria-label="أقسام الاستشارة">
        {canEdit && (
          <>
            <button type="button" aria-pressed={tab === 'categories'} onClick={() => setTab('categories')}>
              المجالات <span>{(categories ?? []).length.toLocaleString('ar-EG')}</span>
            </button>
            <button type="button" aria-pressed={tab === 'packages'} onClick={() => setTab('packages')}>
              الباقات <span>{(packages ?? []).length.toLocaleString('ar-EG')}</span>
            </button>
            <button type="button" aria-pressed={tab === 'experts'} onClick={() => setTab('experts')}>
              الخبراء <span>{(experts ?? []).length.toLocaleString('ar-EG')}</span>
            </button>
          </>
        )}
        {canManageRequests && (
          <button type="button" aria-pressed={tab === 'requests'} onClick={() => setTab('requests')}>
            الطلبات <span>{(requests ?? []).length.toLocaleString('ar-EG')}</span>
            {newRequests > 0 && <b className={styles.badge}>{newRequests.toLocaleString('ar-EG')}</b>}
          </button>
        )}
      </div>
      <div className={styles.toolbar}>
        {tab === 'requests' ? (
          <div className={styles.filters} role="group" aria-label="تصفية حسب الحالة">
            {(['all', ...statuses] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={status === key}
                onClick={() => setStatus(key)}
              >
                {key === 'all' ? 'الكل' : labels[key]}
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}
        <label className={styles.search}>
          <Search size={17} />
          <input
            type="search"
            aria-label="بحث"
            placeholder={tab === 'requests' ? 'الاسم أو الهاتف أو رقم الطلب' : 'بحث'}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mb-4 font-bold text-[#7a2e24]">
          {error}
        </p>
      )}
      {loading && !error && <Skeleton className="mt-4 h-48" />}
      {tab !== 'requests' && catalogRows && !visibleCatalog.length && (
        <div className={styles.empty} role="status">
          <MessageCircle size={34} />
          أضف عنصر عشان يظهر في صفحة الاستشارة.
        </div>
      )}
      {tab !== 'requests' && visibleCatalog.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.table} aria-label="عناصر الاستشارة">
            <thead>
              <tr>
                <th>العنصر</th>
                <th>التفاصيل</th>
                <th>الحالة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {visibleCatalog.map((item) => (
                <tr key={item.id}>
                  <td className={styles.title}>
                    <strong>{itemTitle(item)}</strong>
                    {'specialty' in item ? <small>{item.specialty}</small> : null}
                  </td>
                  <td className={styles.meta}>
                    {'price' in item ? money(item.price) : 'body' in item ? item.body : item.title}
                  </td>
                  <td className={styles.state}>
                    <span className={styles.pill} data-hidden={Boolean(item.hidden)}>
                      {item.hidden ? 'مخفي' : 'ظاهر'}
                    </span>
                  </td>
                  <td className={styles.rowActions}>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          setEditing({
                            kind: tab === 'categories' ? 'category' : tab === 'packages' ? 'package' : 'expert',
                            item,
                          })
                        }
                      >
                        <Pencil size={15} /> تعديل
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() =>
                          void toggleHidden(tab === 'categories' ? 'categories' : tab === 'packages' ? 'packages' : 'experts', item)
                        }
                      >
                        {item.hidden ? <Eye size={17} /> : <EyeOff size={17} />}
                        <span>{item.hidden ? 'إظهار' : 'إخفاء'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        className={styles.danger}
                        onClick={() => setPendingDelete({ kind: tab, item })}
                      >
                        <Trash2 size={16} />
                        <span>حذف</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'requests' && requests && !requestRows.length && (
        <div className={styles.empty} role="status">
          <MessageCircle size={34} />
          {requests.length ? 'مفيش طلبات مطابقة.' : 'لسه مفيش طلبات استشارة.'}
        </div>
      )}
      {tab === 'requests' && requestRows.length > 0 && (
        <div className={styles.panel}>
          <table className={`${styles.table} ${requestStyles.requests}`} aria-label="طلبات الاستشارة">
            <thead>
              <tr>
                <th>العميل</th>
                <th>الهاتف</th>
                <th>الاستشارة</th>
                <th>التاريخ</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {requestRows.map((item) => (
                <tr key={item.id} className={item.status === 'NEW' ? styles.fresh : undefined}>
                  <td className={styles.title}>
                    <strong>{item.customerName}</strong>
                    <small>{item.number}</small>
                  </td>
                  <td className={requestStyles.phone}>
                    <a href={`tel:${item.phone}`} dir="ltr">
                      {item.phone}
                    </a>
                  </td>
                  <td className={`${styles.meta} ${requestStyles.consult}`}>
                    {item.packageTitle}
                    <small>
                      {item.categoryTitle}
                      {item.expertName ? ` · ${item.expertName}` : ''}
                    </small>
                  </td>
                  <td className={`${styles.place} ${requestStyles.date}`}>
                    <time dateTime={item.createdAt}>
                      {date.format(new Date(item.createdAt))}
                      <small>{time.format(new Date(item.createdAt))}</small>
                    </time>
                  </td>
                  <td className={styles.state}>
                    <label className={styles.status} data-status={item.status}>
                      <select
                        aria-label={`حالة طلب ${item.customerName}`}
                        disabled={saving}
                        value={item.status}
                        onChange={(event) => void updateRequest(item, event.target.value)}
                      >
                        {statuses.map((key) => (
                          <option value={key} key={key}>
                            {labels[key]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={14} aria-hidden />
                    </label>
                  </td>
                  <td className={`${styles.rowActions} ${requestStyles.actions}`}>
                    <div className={styles.actions}>
                      <button type="button" onClick={() => setSelectedId(item.id)}>
                        <Eye size={16} /> التفاصيل
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <ConsultEditor
          kind={editing.kind}
          item={editing.item}
          saving={saving}
          error={error}
          dirty={dirty}
          onDirty={() => setDirty(true)}
          onClose={() => {
            setEditing(null);
            setDirty(false);
            setError('');
          }}
          onSave={(payload) => void saveItem(payload)}
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'requests' ? 'حذف طلب الاستشارة' : 'حذف العنصر'}
        description="العنصر هيتحذف من اللوحة ومن صفحة الاستشارة."
        confirmLabel={saving ? 'جاري الحذف…' : 'حذف'}
        onOpenChange={(open) => {
          if (!open && !saving) setPendingDelete(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
      <Dialog.Root open={Boolean(selected)} onOpenChange={(open) => !open && setSelectedId('')}>
        {selected && (
          <Dialog.Portal>
            <Dialog.Overlay className={orderStyles.overlay} />
            <Dialog.Content className={`${orderStyles.sheet} ${cairo.className}`} dir="rtl" aria-describedby={undefined}>
              <header>
                <div>
                  <Dialog.Title>طلب {selected.customerName}</Dialog.Title>
                  <p>{selected.number}</p>
                  <time dateTime={selected.createdAt}>
                    {date.format(new Date(selected.createdAt))}
                    <small>{time.format(new Date(selected.createdAt))}</small>
                  </time>
                </div>
                <Dialog.Close aria-label="إغلاق" className={orderStyles.close}>
                  <X size={19} />
                </Dialog.Close>
              </header>
              <dl className={orderStyles.contact}>
                <div>
                  <dt>الهاتف</dt>
                  <dd>
                    <a dir="ltr" href={`tel:${selected.phone}`}>
                      {selected.phone}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>المكان</dt>
                  <dd>{selected.location}</dd>
                </div>
                <div>
                  <dt>المجال</dt>
                  <dd>{selected.categoryTitle}</dd>
                </div>
                <div>
                  <dt>الباقة</dt>
                  <dd>
                    {selected.packageTitle} · {money(selected.packagePrice)}
                  </dd>
                </div>
                <div>
                  <dt>الخبير</dt>
                  <dd>{selected.expertName || 'ترشيح من الشركة'}</dd>
                </div>
                {selected.crop ? (
                  <div>
                    <dt>المحصول</dt>
                    <dd>{selected.crop}</dd>
                  </div>
                ) : null}
                {selected.notes ? (
                  <div>
                    <dt>وصف المشكلة</dt>
                    <dd>{selected.notes}</dd>
                  </div>
                ) : null}
                {selected.hasPhoto ? (
                  <div>
                    <dt>صورة المشكلة</dt>
                    <dd>
                      <a href={`/api/v1/admin/consult/requests/${selected.id}/photo`} target="_blank" rel="noopener noreferrer">
                        {selected.photoOriginalName || 'عرض الصورة'}
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
              <footer>
                <label className={styles.status} data-status={selected.status}>
                  <select
                    aria-label="حالة الطلب"
                    disabled={saving}
                    value={selected.status}
                    onChange={(event) => void updateRequest(selected, event.target.value)}
                  >
                    {statuses.map((key) => (
                      <option value={key} key={key}>
                        {labels[key]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} aria-hidden />
                </label>
                <a className={styles.preview} href={`https://wa.me/${selected.phone.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer">
                  واتساب
                </a>
                <a className={styles.preview} href={`tel:${selected.phone}`}>
                  <Phone size={15} /> اتصال
                </a>
                <Button type="button" variant="danger" onClick={() => setPendingDelete({ kind: 'requests', item: selected })}>
                  <Trash2 size={16} /> حذف
                </Button>
              </footer>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </AdminShell>
  );
}

export const getServerSideProps: GetServerSideProps = async (ctx) => {
  const auth = await requireAdmin(ctx);
  if (!('props' in auth)) return auth;
  const props = (await auth.props) as { user: { role: string } };
  const requested = ctx.query.tab;
  const fallback: Tab = props.user.role === 'ORDER_MANAGER' ? 'requests' : 'categories';
  const initialTab: Tab =
    requested === 'requests' || requested === 'packages' || requested === 'experts' || requested === 'categories'
      ? requested
      : fallback;
  if (props.user.role === 'ORDER_MANAGER' && initialTab !== 'requests') {
    return { props: { ...props, initialTab: 'requests' } };
  }
  if (props.user.role === 'CONTENT_EDITOR' && initialTab === 'requests') {
    return { props: { ...props, initialTab: 'categories' } };
  }
  return { props: { ...props, initialTab } };
};
