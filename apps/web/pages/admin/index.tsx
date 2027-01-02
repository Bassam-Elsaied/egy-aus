import Head from 'next/head';
import Link from 'next/link';
import { ArrowUpLeft, ImagePlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { adminFetch } from '@/lib/admin';
import { requireAdmin } from '@/lib/admin-ssr';
import { money } from '@/lib/utils';
import styles from '@/styles/dashboard.module.css';

type Overview = {
  products?: { published: number; hidden: number; total: number };
  careers?: { jobs: number; newApplications: number };
  consult?: { experts: number; packages: number };
  consultRequests?: {
    NEW: number;
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
    total: number;
    recent: Array<{ id: string; number: string; status: string; customerName: string; packageTitle: string; packagePrice: number }>;
  };
  orders?: {
    NEW: number;
    CONFIRMED: number;
    COMPLETED: number;
    CANCELLED: number;
    total: number;
    recent: Array<{ id: string; number: string; status: string; customerName: string; total: number }>;
  };
};

const statusLabel: Record<string, string> = {
  NEW: 'جديد',
  CONFIRMED: 'مؤكد',
  COMPLETED: 'مكتمل',
  CANCELLED: 'ملغي',
};

export default function AdminHome({ user }: { user: { role: string } }) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    adminFetch('/api/v1/admin/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <AdminShell role={user.role}>
      <Head>
        <title>نظرة عامة</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>نظرة عامة</h1>
        {user.role !== 'ORDER_MANAGER' && (
          <Link className={styles.edit} href="/admin/content">
            <ImagePlus size={17} /> تعديل صور الموقع
          </Link>
        )}
      </div>
      {error ? <p className="mt-4 font-bold text-[#7a2e24]">{error}</p> : null}
      {!data && !error ? <Skeleton className="mt-6 h-32" /> : null}
      {data ? (
        <div className={styles.metrics}>
          {data.orders && (
            <>
              <Stat label="كل الطلبات" value={data.orders.total} href="/admin/orders" />
              <Stat label="طلبات جديدة" value={data.orders.NEW} href="/admin/orders" />
              <Stat label="طلبات مكتملة" value={data.orders.COMPLETED} href="/admin/orders" />
            </>
          )}
          {data.products && <Stat label="إجمالي المنتجات" value={data.products.total} href="/admin/products" />}
          {data.careers && <Stat label="وظائف منشورة" value={data.careers.jobs} href="/admin/jobs" />}
          {data.careers && <Stat label="تقديمات جديدة" value={data.careers.newApplications} href="/admin/jobs?tab=applications" />}
          {data.consult && <Stat label="خبراء الاستشارة" value={data.consult.experts} href="/admin/consult?tab=experts" />}
          {data.consultRequests && <Stat label="طلبات استشارة جديدة" value={data.consultRequests.NEW} href="/admin/consult?tab=requests" />}
          {data.consultRequests && <Stat label="كل طلبات الاستشارة" value={data.consultRequests.total} href="/admin/consult?tab=requests" />}
          {data.products && !data.orders && (
            <>
              <Stat label="منتجات ظاهرة" value={data.products.published} href="/admin/products" />
              <Stat label="منتجات مخفية" value={data.products.hidden} href="/admin/products" />
            </>
          )}
        </div>
      ) : null}
      {data && (
        <div className={styles.reports}>
          {data.orders && <RecentOrders orders={data.orders} />}
          {data.consultRequests && <RecentConsults requests={data.consultRequests} />}
          <div>
            {data.orders && (
              <Distribution
                title="حالة الطلبات"
                values={[
                  ['جديد', data.orders.NEW],
                  ['مؤكد', data.orders.CONFIRMED],
                  ['مكتمل', data.orders.COMPLETED],
                  ['ملغي', data.orders.CANCELLED],
                ]}
              />
            )}
            {data.products && (
              <Distribution
                title="ظهور المنتجات"
                values={[
                  ['ظاهر', data.products.published],
                  ['مخفي', data.products.hidden],
                ]}
              />
            )}
          </div>
          {!data.orders && data.products && (
            <section>
              <h2>إدارة المتجر</h2>
              <Link href="/admin/products">
                المنتجات والأسعار <ArrowUpLeft size={18} />
              </Link>
              <Link href="/admin/services">
                تعديل وإضافة الخدمات <ArrowUpLeft size={18} />
              </Link>
              <Link href="/admin/content">
                صور الموقع والنصوص <ArrowUpLeft size={18} />
              </Link>
              <Link href="/admin/content?tab=gallery">
                صور وفيديوهات الجالري <ArrowUpLeft size={18} />
              </Link>
              <Link href="/admin/jobs">
                الوظائف والتقديمات <ArrowUpLeft size={18} />
              </Link>
              <Link href="/admin/consult">
                الاستشارة والخبراء <ArrowUpLeft size={18} />
              </Link>
            </section>
          )}
        </div>
      )}
    </AdminShell>
  );
}

function Stat({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href}>
      <span>
        {label}
        <ArrowUpLeft size={17} />
      </span>
      <strong>{new Intl.NumberFormat('ar-EG').format(value)}</strong>
    </Link>
  );
}

function Distribution({ title, values }: { title: string; values: [string, number][] }) {
  const total = values.reduce((sum, [, count]) => sum + count, 0);
  return (
    <section>
      <h2>{title}</h2>
      {values.map(([label, count]) => (
        <div className={styles.row} key={label}>
          {label}
          <div aria-hidden>
            <span style={{ width: `${total ? (100 * count) / total : 0}%` }} />
          </div>
          <strong>{count.toLocaleString('ar-EG')}</strong>
        </div>
      ))}
    </section>
  );
}

function RecentConsults({ requests }: { requests: NonNullable<Overview['consultRequests']> }) {
  return (
    <section>
      <h2>
        أحدث طلبات الاستشارة{' '}
        <Link href="/admin/consult?tab=requests">
          كل الطلبات <ArrowUpLeft size={16} />
        </Link>
      </h2>
      {!requests.recent.length && <p className={styles.empty}>لسه مفيش طلبات استشارة. أول طلب هيوصل هيظهر هنا.</p>}
      <ul>
        {requests.recent.map((item) => (
          <li key={item.id}>
            <div>
              {item.customerName}
              <small>
                {item.number} · {item.packageTitle}
              </small>
            </div>
            <span>{statusLabel[item.status] || item.status}</span>
            <strong>{money(item.packagePrice)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

function RecentOrders({ orders }: { orders: NonNullable<Overview['orders']> }) {
  return (
    <section>
      <h2>
        أحدث الطلبات{' '}
        <Link href="/admin/orders">
          كل الطلبات <ArrowUpLeft size={16} />
        </Link>
      </h2>
      {!orders.recent.length && <p className={styles.empty}>لسه مفيش طلبات. أول طلب هيوصل هيظهر هنا.</p>}
      <ul>
        {orders.recent.map((order) => (
          <li key={order.id}>
            <div>
              {order.customerName}
              <small>{order.number}</small>
            </div>
            <span>{statusLabel[order.status] || order.status}</span>
            <strong>{money(order.total)}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}

export const getServerSideProps = requireAdmin;
