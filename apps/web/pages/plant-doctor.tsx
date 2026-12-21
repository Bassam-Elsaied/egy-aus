import Head from 'next/head';
import Script from 'next/script';
import { GetServerSideProps } from 'next';
import { ArrowRight, ImageUp, RefreshCw } from 'lucide-react';
import { StorefrontShell } from '@/components/layouts/storefront-shell';
import { SiteImage } from '@/components/ui/site-image';
import { siteImage } from '@/lib/site-images';
import { fetchPublished, siteUrl } from '@/lib/api';
import type { Published } from '@/lib/types';
import ui from '@/styles/store.module.css';
import styles from '@/styles/doctor.module.css';

export default function PlantDoctor({ data, origin }: { data: Published; origin: string }) {
  const { content } = data;
  const copy = content.copy;
  const url = `${origin}/plant-doctor`;
  return (
    <>
      <Head>
        <title>{`${copy.doctorPageTitle} | ${content.brand}`}</title>
        <meta name="description" content={content.doctorIntro} />
        <link rel="canonical" href={url} />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={`${copy.doctorPageTitle} | ${content.brand}`} />
        <meta property="og:description" content={content.doctorIntro} />
      </Head>
      <StorefrontShell content={content} currentSection="plant-doctor">
        <main className={styles.page}>
          <a href="/#plant-doctor" className={ui.back}>
            <ArrowRight size={19} aria-hidden />
            {copy.backHome}
          </a>
          <div className={styles.workspace}>
            <form className={styles.form} id="diagnosis">
              <p className={ui.label}>{copy.navDoctor}</p>
              <h1 className={ui.title}>{copy.doctorPageTitle}</h1>
              <p className="leading-8">{copy.doctorInstructions}</p>
              <label htmlFor="photo" className={styles.upload}>
                <ImageUp aria-hidden size={32} strokeWidth={1.5} />
                <strong className="text-lg">{copy.doctorUploadLabel}</strong>
                <span dir="ltr">JPG · PNG · WebP</span>
                <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
              </label>
              <p id="diagnosis-status" role="status" aria-live="polite" className="font-semibold empty:hidden" />
              <progress id="scan-progress" hidden aria-label="تقدّم الفحص" className="w-full accent-canopy" />
              <details>
                <summary className="cursor-pointer font-bold">{copy.doctorManualSummary}</summary>
                <label htmlFor="part" className="mt-3 block font-bold">
                  {copy.doctorPartLabel}
                </label>
                <select id="part" className={styles.field}>
                  <option value="auto">تلقائي</option>
                  <option value="leaf">ورقة النبات</option>
                  <option value="root">جذور النبات</option>
                </select>
                <label htmlFor="plant-name" className="mt-3 block font-bold">
                  {copy.doctorCropLabel}
                </label>
                <input
                  id="plant-name"
                  autoComplete="off"
                  placeholder={copy.doctorCropPlaceholder}
                  maxLength={50}
                  aria-describedby="plant-help"
                  className={styles.field}
                />
                <p id="plant-help" className="text-sm text-muted">
                  {copy.doctorCropHelp}
                </p>
              </details>
              <button className={ui.primary}>
                <RefreshCw size={17} aria-hidden />
                {copy.doctorRetry}
              </button>
            </form>
            <div className={styles.inspection}>
              <div className={styles.visual}>
                <img id="preview" alt="معاينة صورة النبات" hidden />
                <SiteImage src={siteImage(content, 'doctorPage')} alt="" width={900} height={900} sizes="45vw" />
              </div>
              <section className={styles.result} id="diagnosis-result" hidden>
                <h2 className={ui.label}>{copy.doctorResultTitle}</h2>
                <p id="diagnosis-summary" className="mt-3" />
                <ul id="diagnosis-causes" className="mt-3 grid gap-2" />
                <p id="diagnosis-followup" className="mt-3" />
                <p id="leaf-note" className="mt-3 text-sm text-white/75">
                  {copy.doctorScoreNote}
                </p>
              </section>
            </div>
          </div>
          <div className={styles.guide}>
            <p className={ui.description}>
              {copy.doctorCoverage}{' '}
              <a href={copy.doctorModelUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline">
                {copy.doctorModelLink}
              </a>
            </p>
            <div>
              <details>
                <summary>{copy.doctorPestTitle}</summary>
                <p className="mt-2">
                  {copy.doctorPestBody}{' '}
                  <a href="/credits.json" target="_blank" rel="noopener noreferrer" className="font-bold underline">
                    {copy.doctorPestCredits}
                  </a>
                </p>
              </details>
              <details>
                <summary>{copy.doctorCropsTitle}</summary>
                <p className="mt-2">
                  <strong>الفاصوليا</strong> · {copy.doctorBeanBody}{' '}
                  <a href={copy.doctorBeanUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    {copy.doctorBeanSource}
                  </a>
                </p>
                <p>
                  <strong>القمح</strong> · {copy.doctorWheatBody}
                </p>
                <p>
                  <strong>الأرز</strong> · {copy.doctorRiceBody}
                </p>
                <p>
                  {copy.doctorGrainNote}{' '}
                  <a href={copy.doctorGrainUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    {copy.doctorGrainSource}
                  </a>
                </p>
                <p>
                  {copy.doctorAgenda}{' '}
                  <a href={copy.doctorAgendaUrl} target="_blank" rel="noopener noreferrer" className="underline">
                    الأجندة الزراعية
                  </a>
                </p>
              </details>
            </div>
          </div>
        </main>
      </StorefrontShell>
      <Script src="/doctor.js" type="module" strategy="afterInteractive" />
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async () => {
  const data = await fetchPublished();
  if (!data.content.showDoctor) return { redirect: { destination: '/', permanent: false } };
  return { props: { data, origin: siteUrl() } };
};
