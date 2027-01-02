import Head from "next/head";
import { GetServerSideProps } from "next";
import { useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, ArrowUpLeft, X } from "lucide-react";
import { ConsultForm } from "@/components/store/consult-form";
import { StorefrontShell } from "@/components/layouts/storefront-shell";
import { SiteImage } from "@/components/ui/site-image";
import { fetchConsult, fetchPublished, siteUrl } from "@/lib/api";
import { cairo } from "@/lib/fonts";
import type { ConsultCatalog, Published } from "@/lib/types";
import ui from "@/styles/store.module.css";
import styles from "@/styles/consult.module.css";

const money = (value: number) =>
  `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 }).format(value)} ج.م.`;

export default function ConsultPage({
  data,
  catalog,
  origin,
}: {
  data: Published;
  catalog: ConsultCatalog;
  origin: string;
}) {
  const { content } = data;
  const copy = content.copy;
  const [categoryId, setCategoryId] = useState(catalog.categories[0]?.id || "");
  const [packageId, setPackageId] = useState(catalog.packages[0]?.id || "");
  const [expertId, setExpertId] = useState("");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingKey, setBookingKey] = useState(0);
  const pack = catalog.packages.find((item) => item.id === packageId);
  const experts = useMemo(
    () => catalog.experts.filter((item) => item.available),
    [catalog.experts],
  );
  const url = `${origin}/consult`;
  const steps = [
    [
      copy.consultStep1Title || "اختار مشكلتك",
      copy.consultStep1Body || "حدد المجال واكتب التفاصيل أو ارفع صورة.",
    ],
    [
      copy.consultStep2Title || "اختار طريقة الرد",
      copy.consultStep2Body || "صور أو مكالمة أو زيارة، والسعر ظاهر قبل الحجز.",
    ],
    [
      copy.consultStep3Title || "ابعت بياناتك",
      copy.consultStep3Body ||
        "الاسم والهاتف والمكان والمحصول يوصلوا للوحة الإدارة.",
    ],
    [
      copy.consultStep4Title || "نتواصل معاك",
      copy.consultStep4Body || "الفريق يراجع الطلب ويتواصل في الموعد المناسب.",
    ],
  ];

  function openBooking(nextExpertId?: string) {
    if (nextExpertId !== undefined) setExpertId(nextExpertId);
    setBookingOpen(true);
  }

  function setBooking(open: boolean) {
    setBookingOpen(open);
    if (!open) setBookingKey((value) => value + 1);
  }

  return (
    <>
      <Head>
        <title>{`${content.consultTitle} | ${content.brand}`}</title>
        <meta name="description" content={content.consultIntro} />
        <link rel="canonical" href={url} />
        <meta property="og:url" content={url} />
        <meta
          property="og:title"
          content={`${content.consultTitle} | ${content.brand}`}
        />
        <meta property="og:description" content={content.consultIntro} />
      </Head>
      <StorefrontShell content={content} currentSection="consult">
        <main className={styles.page}>
          <a href="/" className={ui.back}>
            <ArrowRight size={19} aria-hidden />
            {copy.backHome}
          </a>
          <header className={styles.hero}>
            <div>
              <p className={ui.label}>
                {copy.consultEyebrow || "الاستشارة الزراعية"}
              </p>
              <h1 className={ui.title}>{content.consultTitle}</h1>
              <p className={`${ui.description} ${styles.intro}`}>
                {content.consultIntro}
              </p>
            </div>
            <p className={styles.stat}>
              <strong>{experts.length.toLocaleString("ar-EG")}</strong>
              {copy.consultExpertsTitle || "خبراء متاحون"}
            </p>
          </header>

          <section className={styles.board} aria-label="اختيار الاستشارة">
            <div>
              <h2 id="consult-problem">
                {copy.consultProblemTitle || "المشكلة في"}
              </h2>
              <div
                className={styles.tiles}
                role="group"
                aria-labelledby="consult-problem"
              >
                {catalog.categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={categoryId === item.id}
                    onClick={() => setCategoryId(item.id)}
                  >
                    {item.image ? (
                      <SiteImage
                        src={item.image}
                        alt=""
                        width={96}
                        height={96}
                        sizes="72px"
                      />
                    ) : (
                      <span aria-hidden />
                    )}
                    <strong>{item.title}</strong>
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h2 id="consult-method">
                {copy.consultMethodTitle || "الباقات"}
              </h2>
              <div
                className={styles.methods}
                role="group"
                aria-labelledby="consult-method"
              >
                {catalog.packages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={packageId === item.id}
                    onClick={() => setPackageId(item.id)}
                  >
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.duration || item.body}</small>
                    </span>
                    <b>{money(item.price)}</b>
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.bar}>
              <p>
                {copy.consultChoice || "اختيارك"}
                <strong>
                  {pack
                    ? `${pack.title}، ${money(pack.price)}`
                    : "اختار نوع الاستشارة"}
                </strong>
              </p>
              <button type="button" onClick={() => openBooking()}>
                {copy.consultContinue || "أكمل الحجز"}
                {pack ? `، ${money(pack.price)}` : ""}
                <ArrowUpLeft size={18} aria-hidden />
              </button>
            </div>
          </section>

          {experts.length ? (
            <section className={styles.band} aria-labelledby="consult-experts">
              <div className={styles.bandHead}>
                <h2 id="consult-experts">
                  {copy.consultExpertsTitle || "خبراء متاحون"}
                </h2>
                <p>
                  {copy.consultExpertsIntro ||
                    "اختار خبير أو سيب الترشيح حسب حالتك."}
                </p>
              </div>
              <div className={styles.rail}>
                <button
                  type="button"
                  className={styles.expert}
                  aria-pressed={!expertId}
                  onClick={() => setExpertId("")}
                >
                  <span className={styles.avatar} aria-hidden>
                    {copy.consultAnyExpert?.slice(0, 1) || "ر"}
                  </span>
                  <span>
                    <strong>{copy.consultAnyExpert || "رشّحوا لي خبير"}</strong>
                    <small>نختار الأنسب حسب المشكلة.</small>
                  </span>
                </button>
                {experts.map((item) => (
                  <article
                    key={item.id}
                    className={styles.expert}
                    data-active={expertId === item.id}
                  >
                    {item.image ? (
                      <SiteImage
                        src={item.image}
                        alt=""
                        width={120}
                        height={120}
                        sizes="72px"
                      />
                    ) : (
                      <span className={styles.avatar} aria-hidden>
                        {item.name.slice(0, 1)}
                      </span>
                    )}
                    <span>
                      {item.available ? (
                        <em>{copy.consultAvailable || "متاح"}</em>
                      ) : null}
                      <strong>{item.name}</strong>
                      <small>
                        {item.specialty} · {item.years.toLocaleString("ar-EG")}{" "}
                        {copy.consultYears || "سنة خبرة"}
                      </small>
                      <button
                        type="button"
                        onClick={() => openBooking(item.id)}
                      >
                        {copy.consultBookExpert || "احجز معه"}
                      </button>
                    </span>
                  </article>
                ))}
              </div>
            </section>
          ) : null}

          <section className={styles.split}>
            <div>
              <h2 id="consult-steps">
                {copy.consultStepsTitle || "من المشكلة إلى الرد"}
              </h2>
              <ol className={styles.steps}>
                {steps.map(([title, body], index) => (
                  <li key={title}>
                    <b>{(index + 1).toLocaleString("ar-EG")}</b>
                    <span>
                      <strong>{title}</strong>
                      <small>{body}</small>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
            <aside className={styles.trust}>
              <h2>{copy.consultTrustTitle || "توصية واضحة حسب الحالة"}</h2>
              <p>
                {copy.consultTrustBody ||
                  "الاستشارة بتتركز على احتياج المحصول والتربة، وبعدين تختار المركب المسجّل المناسب."}
              </p>
            </aside>
          </section>
        </main>
      </StorefrontShell>

      <Dialog.Root open={bookingOpen} onOpenChange={setBooking}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content
            className={`${styles.dialog} ${cairo.className}`}
            dir="rtl"
          >
            <div className={styles.dialogHead}>
              <div>
                <Dialog.Title>
                  {copy.consultFormTitle || "بيانات الحجز"}
                </Dialog.Title>
                <Dialog.Description>
                  اكتب بياناتك وهنتواصل معاك بعد إرسال الطلب.
                </Dialog.Description>
              </div>
              <Dialog.Close className={styles.close} aria-label="إغلاق">
                <X size={18} />
              </Dialog.Close>
            </div>
            <ConsultForm
              key={bookingKey}
              catalog={catalog}
              copy={copy}
              categoryId={categoryId}
              packageId={packageId}
              expertId={expertId}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}

export const getServerSideProps: GetServerSideProps = async () => {
  const data = await fetchPublished();
  if (data.content.showConsult === false)
    return { redirect: { destination: "/", permanent: false } };
  const catalog = await fetchConsult();
  if (!catalog) return { redirect: { destination: "/", permanent: false } };
  return { props: { data, catalog, origin: siteUrl() } };
};
