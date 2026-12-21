import Head from 'next/head';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowDown, ArrowUp, ChevronDown, Eye, Printer, RefreshCw, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireOrders } from '@/lib/admin-ssr';
import { cairo } from '@/lib/fonts';
import type { Order } from '@/lib/types';
import styles from '@/styles/orders.module.css';

const labels = { NEW: 'جديد', CONFIRMED: 'مؤكد', COMPLETED: 'مكتمل', CANCELLED: 'ملغي' } satisfies Record<
  Order['status'],
  string
>;
const statuses = Object.keys(labels) as Order['status'][];
const filters = ['all', ...statuses] as const;
const PAGE_SIZE = 8;
const date = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
const price = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 });
const amount = (value: number) => `${price.format(value)} ج.م`;
const units = (order: Order) => order.items.reduce((sum, item) => sum + item.quantity, 0);
const normalize = (value: string) => value.toLowerCase().replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 1632));

function OrderTime({ createdAt }: { createdAt: string }) {
  const placed = new Date(createdAt);
  return (
    <time dateTime={createdAt}>
      {date.format(placed)} <small>{time.format(placed)}</small>
    </time>
  );
}

function Status({ order, busy, onUpdate }: { order: Order; busy: boolean; onUpdate: (order: Order, status: string) => void }) {
  return (
    <label className={styles.status} data-status={order.status}>
      <select
        aria-label={`حالة الطلب ${order.number}`}
        disabled={busy}
        value={order.status}
        onChange={(event) => onUpdate(order, event.target.value)}
      >
        {statuses.map((key) => (
          <option value={key} key={key}>
            {labels[key]}
          </option>
        ))}
      </select>
      <ChevronDown size={14} aria-hidden />
    </label>
  );
}

export default function AdminOrders({ user }: { user: { role: string } }) {
  const toast = useToast();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<(typeof filters)[number]>('all');
  const [oldestFirst, setOldestFirst] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const selected = orders?.find((order) => order.id === selectedId);
  const printOnOpen = useRef(false);
  const opener = useRef<HTMLButtonElement | null>(null);

  async function load(signal?: AbortSignal) {
    setLoading(true);
    setError('');
    try {
      const data: Order[] = await adminFetch('/api/v1/admin/orders', { signal });
      if (!signal?.aborted) setOrders(data);
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : 'تعذر تحميل الطلبات.');
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!selectedId || !printOnOpen.current) return;
    const frame = requestAnimationFrame(() => {
      printOnOpen.current = false;
      window.print();
    });
    return () => cancelAnimationFrame(frame);
  }, [selectedId]);

  function openOrder(order: Order, button: HTMLButtonElement, print = false) {
    opener.current = button;
    printOnOpen.current = print;
    setSelectedId(order.id);
  }

  async function updateStatus(order: Order, next: string) {
    if (loading || saving || next === order.status) return;
    setSaving(order.id);
    try {
      const updated: Order = await adminFetch(`/api/v1/admin/orders/${order.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setOrders((current) => current?.map((item) => (item.id === updated.id ? updated : item)) ?? null);
      toast.push(`اتحدثت حالة الطلب ${order.number} إلى «${labels[updated.status]}».`);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الحالة.', 'error');
    } finally {
      setSaving('');
    }
  }

  const busy = loading || Boolean(saving);
  const search = normalize(query.trim());
  const matches = (orders ?? []).filter(
    (order) => !search || normalize(`${order.number} ${order.customerName} ${order.phone} ${order.address}`).includes(search),
  );
  const filtered = matches.filter((order) => status === 'all' || order.status === status);
  // The API returns newest first. Only reverse the filtered copy.
  if (oldestFirst) filtered.reverse();
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages);
  const rows = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <AdminShell role={user.role}>
      <Head>
        <title>الطلبات</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className={styles.heading}>
        <h1>الطلبات</h1>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => {
            setPage(1);
            void load();
          }}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> تحديث
        </Button>
      </div>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="تصفية حسب الحالة">
          {filters.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={status === key}
              onClick={() => {
                setStatus(key);
                setPage(1);
              }}
            >
              {key === 'all' ? 'الكل' : labels[key]}
              <span>{key === 'all' ? matches.length : matches.filter((order) => order.status === key).length}</span>
            </button>
          ))}
        </div>
        <label className={styles.search}>
          <Search size={17} aria-hidden />
          <input
            type="search"
            aria-label="بحث في الطلبات"
            placeholder="رقم الطلب، الاسم أو الهاتف"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <button
          className={styles.sort}
          type="button"
          onClick={() => {
            setOldestFirst(!oldestFirst);
            setPage(1);
          }}
        >
          {oldestFirst ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
          {oldestFirst ? 'الأقدم أولًا' : 'الأحدث أولًا'}
        </button>
      </div>
      {error && (
        <p role="alert" className="mb-4 font-bold text-[#7a2e24]">
          {error}
        </p>
      )}
      {!orders && loading && <Skeleton className="h-48" />}
      {orders && !rows.length && (
        <p role="status" className={styles.empty}>
          {orders.length ? 'مفيش طلبات مطابقة للبحث أو الحالة.' : 'لسه مفيش طلبات.'}
        </p>
      )}
      {rows.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.orders} aria-label="قائمة الطلبات" aria-busy={loading}>
            <thead>
              <tr>
                <th scope="col">رقم الطلب</th>
                <th scope="col" aria-sort={oldestFirst ? 'ascending' : 'descending'}>
                  تاريخ الطلب
                </th>
                <th scope="col">العميل</th>
                <th scope="col">الكمية</th>
                <th scope="col">الإجمالي</th>
                <th scope="col">الحالة</th>
                <th scope="col">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((order) => (
                <tr key={order.id} data-status={order.status} aria-busy={saving === order.id}>
                  <td className={styles.number}>
                    <button type="button" dir="ltr" onClick={(event) => openOrder(order, event.currentTarget)}>
                      {order.number}
                    </button>
                  </td>
                  <td className={styles.placed}>
                    <OrderTime createdAt={order.createdAt} />
                  </td>
                  <td className={styles.customer}>
                    <strong>{order.customerName}</strong>
                    <a className="ltr" href={`tel:${order.phone}`}>
                      {order.phone}
                    </a>
                  </td>
                  <td className={styles.qty}>
                    <span>الكمية: </span>
                    {units(order)}
                  </td>
                  <td className={styles.total}>{amount(order.total)}</td>
                  <td className={styles.state}>
                    <Status order={order} busy={busy} onUpdate={updateStatus} />
                  </td>
                  <td className={styles.actions}>
                    <div>
                      <button
                        type="button"
                        aria-label={`تفاصيل ${order.number}`}
                        onClick={(event) => openOrder(order, event.currentTarget)}
                      >
                        <Eye size={16} /> التفاصيل
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        title="طباعة الطلب"
                        aria-label={`طباعة ${order.number}`}
                        onClick={(event) => openOrder(order, event.currentTarget, true)}
                      >
                        <Printer size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button type="button" variant="secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
            السابق
          </Button>
          <span dir="ltr" aria-live="polite">
            {currentPage} / {pages}
          </span>
          <Button type="button" variant="secondary" disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>
            التالي
          </Button>
        </div>
      )}
      <Dialog.Root
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId('');
        }}
      >
        {selected && (
          <Dialog.Portal>
            <Dialog.Overlay className={styles.overlay} />
            <Dialog.Content
              className={`${styles.sheet} ${cairo.className}`}
              dir="rtl"
              aria-describedby={undefined}
              onCloseAutoFocus={(event) => {
                if (opener.current?.isConnected) {
                  event.preventDefault();
                  opener.current.focus();
                }
              }}
            >
              <header>
                <div>
                  <strong dir="ltr">EgyAus</strong>
                  <Dialog.Title>
                    تفاصيل الطلب <bdi dir="ltr">{selected.number}</bdi>
                  </Dialog.Title>
                  <OrderTime createdAt={selected.createdAt} />
                </div>
                <Dialog.Close aria-label="إغلاق" className={styles.close}>
                  <X size={19} />
                </Dialog.Close>
              </header>
              <p className={styles.printStatus}>حالة الطلب: {labels[selected.status]}</p>
              <OrderDetails order={selected} />
              <footer>
                <Status order={selected} busy={busy} onUpdate={updateStatus} />
                <Button type="button" disabled={busy} onClick={() => window.print()}>
                  <Printer size={17} /> طباعة الطلب
                </Button>
              </footer>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
    </AdminShell>
  );
}

function OrderDetails({ order }: { order: Order }) {
  return (
    <>
      <dl className={styles.contact}>
        <div>
          <dt>اسم العميل</dt>
          <dd>{order.customerName}</dd>
        </div>
        <div>
          <dt>رقم الهاتف</dt>
          <dd>
            <a dir="ltr" href={`tel:${order.phone}`}>
              {order.phone}
            </a>
          </dd>
        </div>
        <div>
          <dt>عنوان التوصيل</dt>
          <dd>{order.address}</dd>
        </div>
        {order.notes && (
          <div>
            <dt>ملاحظات العميل</dt>
            <dd>{order.notes}</dd>
          </div>
        )}
      </dl>
      <table className={styles.items} aria-label="منتجات الطلب">
        <thead>
          <tr>
            <th scope="col">المنتج</th>
            <th scope="col">الكمية</th>
            <th scope="col">سعر الوحدة</th>
            <th scope="col">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => (
            <tr key={`${item.productId}-${index}`}>
              <td>
                {item.name}
                {item.en && <small dir="ltr">{item.en}</small>}
              </td>
              <td>{item.quantity}</td>
              <td>{amount(item.unitPrice)}</td>
              <td>{amount(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!order.items.length && <p>تفاصيل المنتجات غير متاحة لهذا الطلب.</p>}
      <div className={styles.summary}>
        <span>إجمالي الطلب</span>
        <strong>{amount(order.total)}</strong>
      </div>
    </>
  );
}

export const getServerSideProps = requireOrders;
