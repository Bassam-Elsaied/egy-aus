import Head from 'next/head';
import { GetServerSideProps } from 'next';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowUpLeft,
  Briefcase,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileUser,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { JobEditor } from '@/components/admin/job-editor';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireContent } from '@/lib/admin-ssr';
import { cairo } from '@/lib/fonts';
import { applicationLabels, employmentLabels } from '@/lib/jobs';
import { useUnsavedWarning } from '@/lib/unsaved';
import type { ApplicationStatus, Job, JobApplication } from '@/lib/types';
import orderStyles from '@/styles/orders.module.css';
import styles from '@/styles/jobs.module.css';

const PAGE_SIZE = 8;
const date = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('ar-EG', { timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' });
const applicationStatuses = Object.keys(applicationLabels) as ApplicationStatus[];
const applicationFilters = ['all', ...applicationStatuses] as const;

function fileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} بايت`;
  return `${Math.round(bytes / 1024).toLocaleString('ar-EG')} ك.ب`;
}

function whatsappHref(phone: string) {
  return `https://wa.me/${phone.replace(/[^\d]/g, '')}`;
}

async function downloadResume(id: string, filename: string) {
  const response = await fetch(`/api/v1/admin/applications/${encodeURIComponent(id)}/resume`, { credentials: 'include' });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'تعذر تنزيل السيرة.');
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export default function AdminJobs({
  user,
  initialTab,
}: {
  user: { role: string };
  initialTab: 'jobs' | 'applications';
}) {
  const toast = useToast();
  const [tab, setTab] = useState<'jobs' | 'applications'>(initialTab);
  const [showCareers, setShowCareers] = useState(true);
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [applications, setApplications] = useState<JobApplication[] | null>(null);
  const [query, setQuery] = useState('');
  const [visibility, setVisibility] = useState('all');
  const [department, setDepartment] = useState('');
  const [jobFilter, setJobFilter] = useState('');
  const [status, setStatus] = useState<(typeof applicationFilters)[number]>(
    initialTab === 'applications' ? 'NEW' : 'all',
  );
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Job | 'new' | null>(null);
  const [dirty, setDirty] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<Job | JobApplication | null>(null);
  const [selectedId, setSelectedId] = useState('');
  const selected = applications?.find((item) => item.id === selectedId);
  useUnsavedWarning(dirty);

  async function loadJobs(signal?: AbortSignal) {
    const data: { showCareers: boolean; jobs: Job[] } = await adminFetch('/api/v1/admin/jobs', { signal });
    if (signal?.aborted) return;
    setShowCareers(data.showCareers);
    setJobs(data.jobs);
  }

  async function loadApplications(signal?: AbortSignal) {
    const data: JobApplication[] = await adminFetch('/api/v1/admin/applications', { signal });
    if (!signal?.aborted) setApplications(data);
  }

  async function load(signal?: AbortSignal) {
    setError('');
    try {
      await Promise.all([loadJobs(signal), loadApplications(signal)]);
    } catch (err) {
      if (!signal?.aborted) setError(err instanceof Error ? err.message : 'تعذر تحميل بيانات التوظيف.');
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  function closeEditor() {
    setEditing(null);
    setDirty(false);
    setError('');
  }

  function openJobs() {
    setTab('jobs');
    setVisibility('all');
    setPage(1);
  }

  function openApplications(nextStatus: (typeof applicationFilters)[number] = 'all', nextJob = jobFilter) {
    setTab('applications');
    setStatus(nextStatus);
    setJobFilter(nextJob);
    setPage(1);
  }

  async function saveJob(payload: Omit<Job, 'id' | 'createdAt'> & { id?: string }, message: string) {
    setSaving(true);
    setError('');
    try {
      const body = {
        title: payload.title,
        department: payload.department,
        location: payload.location,
        employmentType: payload.employmentType,
        description: payload.description,
        requirements: payload.requirements,
        published: payload.published !== false,
      };
      const saved: Job = payload.id
        ? await adminFetch(`/api/v1/admin/jobs/${payload.id}`, { method: 'PATCH', body: JSON.stringify(body) })
        : await adminFetch('/api/v1/admin/jobs', { method: 'POST', body: JSON.stringify(body) });
      setJobs((current) => {
        const list = current ?? [];
        return payload.id ? list.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...list];
      });
      closeEditor();
      toast.push(message);
    } catch (err) {
      const text = err instanceof Error ? err.message : 'تعذر الحفظ.';
      if (editing) setError(text);
      else toast.push(text, 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(job: Job) {
    setSaving(true);
    try {
      const saved: Job = await adminFetch(`/api/v1/admin/jobs/${job.id}/published`, {
        method: 'PATCH',
        body: JSON.stringify({ published: !job.published }),
      });
      setJobs((current) => current?.map((item) => (item.id === saved.id ? saved : item)) ?? null);
      toast.push(saved.published ? 'الوظيفة ظاهرة في الموقع.' : 'الوظيفة مخفية من الموقع.');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الظهور.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function togglePage(next: boolean) {
    setSaving(true);
    try {
      const result: { showCareers: boolean } = await adminFetch('/api/v1/admin/careers', {
        method: 'PATCH',
        body: JSON.stringify({ showCareers: next }),
      });
      setShowCareers(result.showCareers);
      toast.push(result.showCareers ? 'صفحة التوظيف ظاهرة في الموقع.' : 'تم إخفاء صفحة التوظيف من الموقع.');
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر تحديث الصفحة.', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function updateApplication(item: JobApplication, next: string) {
    if (next === item.status) return;
    setSaving(true);
    try {
      const updated: JobApplication = await adminFetch(`/api/v1/admin/applications/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      setApplications((current) => current?.map((row) => (row.id === updated.id ? updated : row)) ?? null);
      toast.push(`اتحدثت حالة التقديم إلى «${applicationLabels[updated.status]}».`);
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
      if ('title' in pendingDelete) {
        await adminFetch(`/api/v1/admin/jobs/${pendingDelete.id}`, { method: 'DELETE' });
        setJobs((current) => current?.filter((item) => item.id !== pendingDelete.id) ?? null);
        setApplications((current) => current?.filter((item) => item.jobId !== pendingDelete.id) ?? null);
        if (jobFilter === pendingDelete.id) setJobFilter('');
        toast.push('تم حذف الوظيفة وتقديماتها.');
      } else {
        await adminFetch(`/api/v1/admin/applications/${pendingDelete.id}`, { method: 'DELETE' });
        setApplications((current) => current?.filter((item) => item.id !== pendingDelete.id) ?? null);
        if (selectedId === pendingDelete.id) setSelectedId('');
        toast.push('تم حذف التقديم.');
      }
      setPendingDelete(null);
    } catch (err) {
      toast.push(err instanceof Error ? err.message : 'تعذر الحذف.', 'error');
    } finally {
      setSaving(false);
    }
  }

  const allJobs = jobs ?? [];
  const allApps = applications ?? [];
  const departments = [...new Set(allJobs.map((job) => job.department))];
  const newApps = allApps.filter((item) => item.status === 'NEW').length;
  const search = query.trim().toLowerCase();
  const searchedJobs = allJobs.filter(
    (job) =>
      `${job.title} ${job.department} ${job.location}`.toLowerCase().includes(search) &&
      (!department || job.department === department),
  );
  const visibleMatches = searchedJobs.filter((job) => job.published).length;
  const hiddenMatches = searchedJobs.length - visibleMatches;
  const jobMatches = searchedJobs.filter(
    (job) => visibility === 'all' || Boolean(job.published) === (visibility === 'visible'),
  );
  const jobPages = Math.max(1, Math.ceil(jobMatches.length / PAGE_SIZE));
  const jobPage = Math.min(page, jobPages);
  const jobRows = jobMatches.slice((jobPage - 1) * PAGE_SIZE, jobPage * PAGE_SIZE);
  const appMatches = allApps.filter(
    (item) =>
      `${item.applicantName} ${item.email} ${item.phone} ${item.jobTitle}`.toLowerCase().includes(search) &&
      (!jobFilter || item.jobId === jobFilter) &&
      (status === 'all' || item.status === status),
  );
  const appPages = Math.max(1, Math.ceil(appMatches.length / PAGE_SIZE));
  const appPage = Math.min(page, appPages);
  const appRows = appMatches.slice((appPage - 1) * PAGE_SIZE, appPage * PAGE_SIZE);
  const busy = saving || jobs === null;
  const appCounts = new Map<string, number>();
  for (const item of allApps) appCounts.set(item.jobId, (appCounts.get(item.jobId) ?? 0) + 1);

  function jobApps(job: Job) {
    if (applications) return appCounts.get(job.id) ?? 0;
    return job.applicationsCount ?? 0;
  }

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>التوظيف</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <div className={styles.heading}>
        <h1>التوظيف</h1>
        <div className={styles.tools}>
          {showCareers && (
            <a className={styles.preview} href="/careers" target="_blank" rel="noopener noreferrer">
              عرض الصفحة <ArrowUpLeft size={16} />
            </a>
          )}
          <Switch label="إظهار الصفحة" checked={showCareers} onCheckedChange={(checked) => void togglePage(checked)} />
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setPage(1);
              void load();
            }}
          >
            <RefreshCw size={16} className={jobs === null ? 'animate-spin' : ''} /> تحديث
          </Button>
          <Button type="button" disabled={jobs === null || saving} onClick={() => setEditing('new')}>
            <Plus size={18} /> إضافة وظيفة
          </Button>
        </div>
      </div>
      {!showCareers && (
        <div className={styles.warning}>
          <div>
            <strong>صفحة التوظيف مخفية عن الزوار</strong>
            <p>الرابط مش ظاهر في الموقع لحد ما تفعّل الإظهار.</p>
          </div>
        </div>
      )}
      <div className={styles.sections} role="tablist" aria-label="أقسام التوظيف">
        <button type="button" aria-pressed={tab === 'jobs'} onClick={openJobs}>
          الوظائف <span>{allJobs.length.toLocaleString('ar-EG')}</span>
        </button>
        <button type="button" aria-pressed={tab === 'applications'} onClick={() => openApplications()}>
          التقديمات <span>{allApps.length.toLocaleString('ar-EG')}</span>
          {newApps > 0 && <b className={styles.badge}>{newApps.toLocaleString('ar-EG')}</b>}
        </button>
      </div>
      <div className={styles.toolbar}>
        {tab === 'jobs' ? (
          <div className={styles.filters} role="group" aria-label="حالة الظهور">
            {[
              ['all', 'الكل', searchedJobs.length],
              ['visible', 'ظاهرة', visibleMatches],
              ['hidden', 'مخفية', hiddenMatches],
            ].map(([key, label, count]) => (
              <button
                key={String(key)}
                type="button"
                aria-pressed={visibility === key}
                onClick={() => {
                  setVisibility(String(key));
                  setPage(1);
                }}
              >
                {label} <span>{Number(count).toLocaleString('ar-EG')}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.filters} role="group" aria-label="تصفية حسب الحالة">
            {applicationFilters.map((key) => {
              const count =
                key === 'all'
                  ? allApps.filter((item) => !jobFilter || item.jobId === jobFilter).length
                  : allApps.filter((item) => item.status === key && (!jobFilter || item.jobId === jobFilter)).length;
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={status === key}
                  onClick={() => {
                    setStatus(key);
                    setPage(1);
                  }}
                >
                  {key === 'all' ? 'الكل' : applicationLabels[key]}
                  <span className={key === 'NEW' ? styles.badge : undefined}>{count.toLocaleString('ar-EG')}</span>
                </button>
              );
            })}
          </div>
        )}
        <div className={styles.query}>
          <label className={styles.search}>
            <Search size={17} />
            <input
              type="search"
              aria-label={tab === 'jobs' ? 'بحث في الوظائف' : 'بحث في التقديمات'}
              placeholder={tab === 'jobs' ? 'المسمى أو المجال أو المكان' : 'الاسم أو الهاتف أو الوظيفة'}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>
          {tab === 'jobs' ? (
            <label className={styles.select}>
              <select
                aria-label="المجال"
                value={department}
                onChange={(event) => {
                  setDepartment(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">كل المجالات</option>
                {departments.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
              <ChevronDown size={16} />
            </label>
          ) : (
            <label className={styles.select}>
              <select
                aria-label="الوظيفة"
                value={jobFilter}
                onChange={(event) => {
                  setJobFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">كل الوظائف</option>
                {allJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} />
            </label>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="mb-4 font-bold text-[#7a2e24]">
          {error}
        </p>
      )}
      {jobs === null && !error && <Skeleton className="mt-4 h-48" />}
      {tab === 'jobs' && jobs && !jobRows.length && (
        <div className={styles.empty} role="status">
          <Briefcase size={34} />
          {allJobs.length ? 'لا توجد وظائف مطابقة.' : 'أضف أول وظيفة لتظهر في صفحة التوظيف.'}
          {!allJobs.length && (
            <Button type="button" onClick={() => setEditing('new')}>
              <Plus size={16} /> إضافة وظيفة
            </Button>
          )}
        </div>
      )}
      {tab === 'jobs' && jobRows.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.table} aria-label="الوظائف" aria-busy={saving}>
            <thead>
              <tr>
                <th>الوظيفة</th>
                <th>المجال</th>
                <th>المكان</th>
                <th>التقديمات</th>
                <th>الحالة</th>
                <th>الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {jobRows.map((job) => (
                <tr key={job.id}>
                  <td className={styles.title}>
                    <strong>{job.title}</strong>
                    <small>{employmentLabels[job.employmentType]}</small>
                  </td>
                  <td className={styles.meta}>{job.department}</td>
                  <td className={styles.place}>{job.location}</td>
                  <td className={styles.apps}>
                    <button
                      type="button"
                      className={styles.count}
                      onClick={() => openApplications('all', job.id)}
                    >
                      {jobApps(job).toLocaleString('ar-EG')}
                    </button>
                  </td>
                  <td className={styles.state}>
                    <span className={styles.pill} data-hidden={!job.published}>
                      {job.published ? 'ظاهرة' : 'مخفية'}
                    </span>
                  </td>
                  <td className={styles.rowActions}>
                    <div className={styles.actions}>
                      <button type="button" disabled={saving} onClick={() => setEditing(job)}>
                        <Pencil size={15} /> تعديل
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        aria-label={`${job.published ? 'إخفاء' : 'إظهار'} ${job.title}`}
                        onClick={() => void togglePublished(job)}
                      >
                        {job.published ? <EyeOff size={17} /> : <Eye size={17} />}
                        <span>{job.published ? 'إخفاء' : 'إظهار'}</span>
                      </button>
                      {job.published && showCareers && (
                        <a
                          href={`/careers?job=${encodeURIComponent(job.id)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`عرض ${job.title} في الموقع`}
                          className={styles.icon}
                        >
                          <ArrowUpLeft size={16} />
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        className={styles.danger}
                        aria-label={`حذف ${job.title}`}
                        onClick={() => setPendingDelete(job)}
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
          {jobPages > 1 && (
            <div className={styles.pagination}>
              <Button variant="secondary" disabled={jobPage <= 1} onClick={() => setPage(jobPage - 1)}>
                <ChevronRight size={16} /> السابق
              </Button>
              <span>
                {jobPage} من {jobPages}
              </span>
              <Button variant="secondary" disabled={jobPage >= jobPages} onClick={() => setPage(jobPage + 1)}>
                التالي <ChevronLeft size={16} />
              </Button>
            </div>
          )}
        </div>
      )}
      {tab === 'applications' && applications && !appRows.length && (
        <div className={styles.empty} role="status">
          <FileUser size={34} />
          {allApps.length ? 'مفيش تقديمات مطابقة.' : 'لسه مفيش تقديمات.'}
        </div>
      )}
      {tab === 'applications' && appRows.length > 0 && (
        <div className={styles.panel}>
          <table className={styles.table} aria-label="التقديمات" aria-busy={saving}>
            <thead>
              <tr>
                <th>المتقدم</th>
                <th>الوظيفة</th>
                <th>التاريخ</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {appRows.map((item) => (
                <tr key={item.id} className={item.status === 'NEW' ? styles.fresh : undefined}>
                  <td className={styles.title}>
                    <strong>{item.applicantName}</strong>
                    <a href={`tel:${item.phone}`} dir="ltr">
                      {item.phone}
                    </a>
                    <small>{item.email}</small>
                  </td>
                  <td className={styles.meta}>
                    {item.jobTitle}
                    <small>{item.department}</small>
                  </td>
                  <td className={styles.place}>
                    <time dateTime={item.createdAt}>
                      {date.format(new Date(item.createdAt))}
                      <small>{time.format(new Date(item.createdAt))}</small>
                    </time>
                  </td>
                  <td className={styles.state}>
                    <label className={styles.status} data-status={item.status}>
                      <select
                        aria-label={`حالة تقديم ${item.applicantName}`}
                        disabled={saving}
                        value={item.status}
                        onChange={(event) => void updateApplication(item, event.target.value)}
                      >
                        {applicationStatuses.map((key) => (
                          <option value={key} key={key}>
                            {applicationLabels[key]}
                          </option>
                        ))}
                      </select>
                      <ChevronDown size={14} aria-hidden />
                    </label>
                  </td>
                  <td className={styles.rowActions}>
                    <div className={styles.actions}>
                      <button type="button" onClick={() => setSelectedId(item.id)}>
                        <Eye size={16} /> التفاصيل
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        aria-label={`تنزيل سيرة ${item.applicantName}`}
                        onClick={() =>
                          downloadResume(item.id, item.resumeOriginalName).catch((err) =>
                            toast.push(err instanceof Error ? err.message : 'تعذر التنزيل.', 'error'),
                          )
                        }
                      >
                        <Download size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {appPages > 1 && (
            <div className={styles.pagination}>
              <Button variant="secondary" disabled={appPage <= 1} onClick={() => setPage(appPage - 1)}>
                <ChevronRight size={16} /> السابق
              </Button>
              <span>
                {appPage} من {appPages}
              </span>
              <Button variant="secondary" disabled={appPage >= appPages} onClick={() => setPage(appPage + 1)}>
                التالي <ChevronLeft size={16} />
              </Button>
            </div>
          )}
        </div>
      )}
      {editing && (
        <JobEditor
          job={editing === 'new' ? undefined : editing}
          departments={[...new Set(allJobs.map((job) => job.department))]}
          saving={saving}
          error={error}
          dirty={dirty}
          onDirty={() => setDirty(true)}
          onClose={closeEditor}
          onSave={(next) => void saveJob(next, editing === 'new' ? 'تمت إضافة الوظيفة.' : 'تم حفظ الوظيفة.')}
        />
      )}
      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete && 'title' in pendingDelete ? 'حذف الوظيفة' : 'حذف التقديم'}
        description={
          pendingDelete && 'title' in pendingDelete
            ? `سيتم حذف «${pendingDelete.title}» وكل التقديمات المرتبطة بها.`
            : 'سيتم حذف التقديم وملف السيرة الذاتية.'
        }
        confirmLabel={saving ? 'جاري الحذف…' : 'حذف'}
        onOpenChange={(open) => {
          if (!open && !saving) setPendingDelete(null);
        }}
        onConfirm={() => void confirmDelete()}
      />
      <Dialog.Root
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId('');
        }}
      >
        {selected && (
          <Dialog.Portal>
            <Dialog.Overlay className={orderStyles.overlay} />
            <Dialog.Content className={`${orderStyles.sheet} ${styles.sheet} ${cairo.className}`} dir="rtl" aria-describedby={undefined}>
              <header>
                <div>
                  <Dialog.Title>تقديم {selected.applicantName}</Dialog.Title>
                  <p>{selected.jobTitle}</p>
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
                  <dt>البريد</dt>
                  <dd>
                    <a dir="ltr" href={`mailto:${selected.email}`}>
                      {selected.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>السيرة الذاتية</dt>
                  <dd className={styles.file}>
                    {selected.resumeOriginalName}
                    <small>{fileSize(selected.resumeSize)}</small>
                  </dd>
                </div>
                {selected.coverLetter && (
                  <div>
                    <dt>نبذة المتقدم</dt>
                    <dd>{selected.coverLetter}</dd>
                  </div>
                )}
              </dl>
              <footer>
                <label className={styles.status} data-status={selected.status}>
                  <select
                    aria-label="حالة التقديم"
                    disabled={saving}
                    value={selected.status}
                    onChange={(event) => void updateApplication(selected, event.target.value)}
                  >
                    {applicationStatuses.map((key) => (
                      <option value={key} key={key}>
                        {applicationLabels[key]}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} aria-hidden />
                </label>
                <a className={styles.preview} href={whatsappHref(selected.phone)} target="_blank" rel="noopener noreferrer">
                  واتساب
                </a>
                <a className={styles.preview} href={`tel:${selected.phone}`}>
                  <Phone size={15} /> اتصال
                </a>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    downloadResume(selected.id, selected.resumeOriginalName).catch((err) =>
                      toast.push(err instanceof Error ? err.message : 'تعذر التنزيل.', 'error'),
                    )
                  }
                >
                  <Download size={16} /> تنزيل السيرة
                </Button>
                <Button type="button" variant="danger" onClick={() => setPendingDelete(selected)}>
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
  const auth = await requireContent(ctx);
  if (!('props' in auth)) return auth;
  return {
    props: {
      ...(await auth.props),
      initialTab: ctx.query.tab === 'applications' ? 'applications' : 'jobs',
    },
  };
};
