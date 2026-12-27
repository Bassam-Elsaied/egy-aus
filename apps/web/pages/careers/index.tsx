import Head from 'next/head';
import { GetServerSideProps } from 'next';
import { useMemo, useState } from 'react';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { ApplyForm } from '@/components/store/apply-form';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { fetchJobs, fetchPublished, siteUrl } from '@/lib/api';
import { employmentLabel } from '@/lib/jobs';
import type { Job, Published, SiteCopy } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/careers.module.css';

export default function CareersPage({
  data,
  jobs,
  origin,
  selectedId: initialId,
}: {
  data: Published;
  jobs: Job[];
  origin: string;
  selectedId: string;
}) {
  const { content } = data;
  const copy = content.copy;
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('');
  const [selectedId, setSelectedId] = useState(initialId || jobs[0]?.id || '');
  const departments = useMemo(() => [...new Set(jobs.map((job) => job.department))], [jobs]);
  const matches = jobs.filter((job) => {
    const haystack = `${job.title} ${job.department} ${job.location}`.toLowerCase();
    return haystack.includes(query.trim().toLowerCase()) && (!department || job.department === department);
  });
  const selected = matches.find((job) => job.id === selectedId) ?? matches[0] ?? null;
  const url = `${origin}/careers`;

  return (
    <>
      <Head>
        <title>{`${content.careersTitle} | ${content.brand}`}</title>
        <meta name="description" content={content.careersIntro} />
        <link rel="canonical" href={url} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={`${content.careersTitle} | ${content.brand}`} />
        <meta property="og:description" content={content.careersIntro} />
      </Head>
      <StorefrontShell content={content} currentSection="careers">
        <main className={styles.page}>
          <a href="/" className={ui.back}>
            <ArrowRight size={19} aria-hidden />
            {copy.backHome}
          </a>
          <header className={styles.hero}>
            <p className={ui.label}>{copy.careersEyebrow}</p>
            <h1 className={ui.title}>{content.careersTitle}</h1>
            <p className={`${ui.description} ${styles.intro}`}>{content.careersIntro}</p>
            <div className={styles.filters}>
              <label className={styles.search}>
                <Search size={18} aria-hidden />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label={copy.careersSearchLabel}
                  placeholder={copy.careersSearchPlaceholder}
                />
              </label>
              {departments.length > 1 && (
                <div className={styles.chips} role="group" aria-label={copy.careersAllDepartments}>
                  <button type="button" aria-pressed={!department} onClick={() => setDepartment('')}>
                    {copy.careersAllDepartments}
                  </button>
                  {departments.map((name) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={department === name}
                      onClick={() => setDepartment(department === name ? '' : name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </header>
          <section className={styles.workspace} aria-label={copy.navCareers}>
            <div className={styles.list}>
              <p className={styles.count} role="status">
                {copy.careersLatest}
                <span> / {matches.length.toLocaleString('ar-EG')} {copy.careersOpenings}</span>
              </p>
              {matches.length ? (
                <div className={styles.jobs}>
                  {matches.map((job) => (
                    <button
                      key={job.id}
                      type="button"
                      className={styles.job}
                      aria-current={selected?.id === job.id ? 'true' : undefined}
                      onClick={() => {
                        setSelectedId(job.id);
                        if (window.matchMedia('(max-width: 860px)').matches) {
                          document.getElementById('job-detail')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                    >
                      <span className={styles.meta}>
                        <span className={styles.chip}>{job.department}</span>
                        <span className={styles.chip}>{employmentLabel(job.employmentType, copy)}</span>
                      </span>
                      <strong>{job.title}</strong>
                      <small>
                        <MapPin size={14} aria-hidden />
                        {job.location}
                      </small>
                    </button>
                  ))}
                </div>
              ) : (
                <p role="status" className={styles.empty}>
                  {jobs.length ? copy.careersEmptySearch || 'مفيش وظائف مطابقة للبحث.' : copy.careersEmpty}
                </p>
              )}
            </div>
            <div id="job-detail" className={styles.detail}>
              {selected ? (
                <JobPanel job={selected} copy={copy} />
              ) : jobs.length ? null : (
                <p role="status" className={styles.empty}>
                  {copy.careersEmpty}
                </p>
              )}
            </div>
          </section>
        </main>
      </StorefrontShell>
    </>
  );
}

function JobPanel({ job, copy }: { job: Job; copy: SiteCopy }) {
  return (
    <article className={styles.panel}>
      <div className={styles.meta}>
        <span className={styles.chip}>{job.department}</span>
        <span className={styles.chip}>
          <MapPin size={14} aria-hidden />
          {job.location}
        </span>
        <span className={styles.chip}>{employmentLabel(job.employmentType, copy)}</span>
      </div>
      <h2>{job.title}</h2>
      <section>
        <h3 className={ui.label}>{copy.careersDescription}</h3>
        <p className={styles.prose}>{job.description}</p>
      </section>
      {job.requirements ? (
        <section>
          <h3 className={ui.label}>{copy.careersRequirements}</h3>
          <p className={styles.prose}>{job.requirements}</p>
        </section>
      ) : null}
      <ApplyForm key={job.id} job={job} copy={copy} />
    </article>
  );
}

export const getServerSideProps: GetServerSideProps = async ({ query }) => {
  const data = await fetchPublished();
  if (!data.content.showCareers) return { redirect: { destination: '/', permanent: false } };
  const jobs = await fetchJobs();
  const selectedId = typeof query.job === 'string' ? query.job : '';
  return { props: { data, jobs, origin: siteUrl(), selectedId } };
};
