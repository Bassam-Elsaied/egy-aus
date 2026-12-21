import { Contact, Globe2, KeyRound, Save, Search, ShieldCheck, Sparkles, Undo2 } from 'lucide-react';
import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import { FormEvent, useEffect, useState } from 'react';
import { PasswordDialog } from '@/components/admin/password-dialog';
import { AdminShell } from '@/components/layouts/admin-shell';
import { Button } from '@/components/ui/button';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { adminFetch } from '@/lib/admin';
import { requireContent } from '@/lib/admin-ssr';
import { siteUrl } from '@/lib/api';
import { descriptionTarget, homeSeo, suggestHomeSeo, titleTarget } from '@/lib/home-seo';
import type { Published, SiteContent } from '@/lib/types';
import { useUnsavedWarning } from '@/lib/unsaved';
import styles from '@/styles/settings.module.css';

type SeoFields = Pick<SiteContent, 'seoTitle' | 'seoDescription'>;
type Props = { user: { role: string; username: string }; host: string };
const editable = ['phone', 'whatsapp', 'email', 'address', 'seoTitle', 'seoDescription'] as const;

function SeoLabel({ field, label, value, target }: { field: keyof SeoFields; label: string; value: string; target: number }) {
  const length = Array.from(value.trim()).length;
  return (
    <div className={styles.row}>
      <label htmlFor={field}>{label}</label>
      <span id={`${field}-count`} className={styles.counter} data-long={length > target}>
        {length > target && 'قد يظهر النص مختصرًا · '}
        <bdi dir="ltr">{length} / {target}</bdi> حرف
      </span>
    </div>
  );
}

export default function AdminSettings({ user, host }: Props) {
  const toast = useToast();
  const [data, setData] = useState<Published | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [beforeGeneration, setBeforeGeneration] = useState<SeoFields | null>(null);
  const dirty = editable.some((key) => data?.content[key] !== draft?.[key]);
  const preview = draft && homeSeo(draft);
  useUnsavedWarning(dirty);

  function load() {
    setError('');
    adminFetch('/api/v1/admin/content')
      .then((payload: Published) => {
        setData(payload);
        setDraft(payload.content);
      })
      .catch((err) => setError(err.message));
  }

  useEffect(load, []);

  function generate() {
    if (!draft) return;
    if (beforeGeneration) {
      setDraft({ ...draft, ...beforeGeneration });
      setBeforeGeneration(null);
      return;
    }
    const suggestion = suggestHomeSeo(draft);
    if (suggestion.seoTitle === draft.seoTitle && suggestion.seoDescription === draft.seoDescription) {
      toast.push('العنوان والوصف مطابقين للاقتراح الحالي.');
      return;
    }
    setBeforeGeneration({ seoTitle: draft.seoTitle, seoDescription: draft.seoDescription });
    setDraft({ ...draft, ...suggestion });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data || !draft || !dirty || saving) return;
    setSaving(true);
    setError('');
    const content = { ...draft };
    for (const key of editable) content[key] = content[key].trim();
    try {
      const result = await adminFetch('/api/v1/admin/content', {
        method: 'PUT',
        body: JSON.stringify({ revision: data.revision, content }),
      });
      setData({ revision: result.revision, content });
      setDraft(content);
      setBeforeGeneration(null);
      toast.push('اتحفظت الإعدادات واتنشرت.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر الحفظ.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell role={user.role} dirty={dirty}>
      <Head>
        <title>الإعدادات</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      <header className={styles.header}>
        <h1>الإعدادات</h1>
        <div className={styles.actions}>
          {dirty && <span role="status">تعديلات غير محفوظة</span>}
          <Button type="submit" form="settings" disabled={!dirty || saving}>
            <Save size={17} />
            {saving ? 'جارٍ الحفظ…' : 'حفظ ونشر'}
          </Button>
        </div>
      </header>
      {error && (
        <div role="alert" className="mb-4 flex items-center gap-3 font-bold text-[#7a2e24]">
          {error}
          {!draft && <Button variant="secondary" onClick={load}>إعادة المحاولة</Button>}
        </div>
      )}
      {draft && preview ? (
        <form id="settings" onSubmit={submit}>
          <fieldset className={styles.grid} disabled={saving}>
            <section className={styles.card}>
              <h2><Contact />بيانات التواصل</h2>
              <div className={styles.phones}>
                <Field label="هاتف التواصل">
                  <Input type="tel" dir="ltr" maxLength={28} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} required />
                </Field>
                <Field label="واتساب الطلبات">
                  <Input type="tel" dir="ltr" maxLength={28} value={draft.whatsapp} onChange={(event) => setDraft({ ...draft, whatsapp: event.target.value })} required />
                </Field>
              </div>
              <Field label="البريد الإلكتروني">
                <Input type="email" dir="ltr" value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} required />
              </Field>
              <Field label="العنوان">
                <Textarea rows={2} className="min-h-20" value={draft.address} onChange={(event) => setDraft({ ...draft, address: event.target.value })} />
              </Field>
            </section>
            <section className={`${styles.card} ${styles.seo}`}>
              <div className={styles.row}>
                <h2><Search />محركات البحث (SEO)</h2>
                <Button type="button" variant="ghost" className={styles.generate} onClick={generate}>
                  {beforeGeneration ? <><Undo2 size={17} />تراجع عن التوليد</> : <><Sparkles size={17} />توليد تلقائي</>}
                </Button>
              </div>
              <div className={styles.field}>
                <SeoLabel field="seoTitle" label="عنوان الصفحة الرئيسية" value={draft.seoTitle} target={titleTarget} />
                <Input
                  id="seoTitle"
                  aria-describedby="seoTitle-count"
                  placeholder={`${draft.brand} ${draft.tagline}`}
                  value={draft.seoTitle}
                  onChange={(event) => {
                    setBeforeGeneration(null);
                    setDraft({ ...draft, seoTitle: event.target.value });
                  }}
                />
              </div>
              <div className={styles.field}>
                <SeoLabel field="seoDescription" label="وصف الصفحة" value={draft.seoDescription} target={descriptionTarget} />
                <Textarea
                  id="seoDescription"
                  aria-describedby="seoDescription-count"
                  rows={3}
                  placeholder={draft.intro}
                  value={draft.seoDescription}
                  onChange={(event) => {
                    setBeforeGeneration(null);
                    setDraft({ ...draft, seoDescription: event.target.value });
                  }}
                />
              </div>
              <div className={styles.preview}>
                <h3>معاينة نتيجة البحث</h3>
                <div>
                  <div className={styles.domain}>
                    <Globe2 size={17} />
                    <bdi dir="ltr">{host}</bdi>
                  </div>
                  <strong>{preview.title}</strong>
                  <p>{preview.description}</p>
                </div>
              </div>
            </section>
            <section className={`${styles.card} ${styles.security}`}>
              <div>
                <h2><ShieldCheck />أمان الحساب</h2>
                <p>اسم المستخدم: <bdi>{user.username}</bdi></p>
              </div>
              <Button type="button" variant="secondary" onClick={() => setPasswordOpen(true)}>
                <KeyRound size={16} />تغيير كلمة المرور
              </Button>
            </section>
          </fieldset>
        </form>
      ) : !error && <Skeleton className="h-80" />}
      {passwordOpen && <PasswordDialog username={user.username} onClose={() => setPasswordOpen(false)} />}
    </AdminShell>
  );
}

export const getServerSideProps: GetServerSideProps = async (context) => {
  const result = await requireContent(context);
  if (!('props' in result)) return result;
  return { props: { ...await result.props, host: new URL(siteUrl()).host } };
};
