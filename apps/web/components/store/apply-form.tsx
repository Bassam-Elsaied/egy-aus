'use client';

import { FormEvent, useState } from 'react';
import { FileUp } from 'lucide-react';
import { Field, Input, Textarea } from '@/components/ui/field';
import type { Job, SiteCopy } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/careers.module.css';

export function ApplyForm({ job, copy }: { job: Job; copy: SiteCopy }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [resumeName, setResumeName] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const body = new FormData(form);
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/v1/jobs/${encodeURIComponent(job.id)}/apply`, {
        method: 'POST',
        body,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'تعذر إرسال التقديم.');
      setDone(true);
      form.reset();
      setResumeName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر إرسال التقديم.');
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className={styles.success} role="status">
        <p className={ui.label}>{copy.careersApply}</p>
        <strong>{copy.careersSubmitted}</strong>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <h2>{copy.careersApply}</h2>
      <div className={styles.fields}>
        <Field label={copy.careersApplicantName}>
          <Input name="applicantName" required minLength={2} maxLength={120} autoComplete="name" />
        </Field>
        <Field label={copy.careersApplicantPhone}>
          <Input name="phone" type="tel" dir="ltr" required maxLength={28} autoComplete="tel" placeholder="01xxxxxxxxx" />
        </Field>
        <div className={styles.wide}>
          <Field label={copy.careersApplicantEmail}>
            <Input name="email" type="email" dir="ltr" required maxLength={160} autoComplete="email" placeholder="name@example.com" />
          </Field>
        </div>
        <div className={styles.wide}>
          <Field label={copy.careersCoverLetter}>
            <Textarea name="coverLetter" maxLength={1500} />
          </Field>
        </div>
        <label className={`${styles.resume} ${styles.wide}`}>
          <FileUp size={22} strokeWidth={1.6} aria-hidden />
          <strong>{copy.careersResume}</strong>
          <span>{resumeName || 'PDF · حتى 8 ميجا'}</span>
          <input
            name="resume"
            type="file"
            accept="application/pdf,.pdf"
            required
            onChange={(event) => setResumeName(event.target.files?.[0]?.name || '')}
          />
        </label>
      </div>
      {error ? (
        <p role="alert" className="font-bold text-[#7a2e24]">
          {error}
        </p>
      ) : null}
      <button className={ui.primary} type="submit" disabled={busy}>
        {busy ? 'جاري الإرسال…' : copy.careersSubmit}
      </button>
    </form>
  );
}
