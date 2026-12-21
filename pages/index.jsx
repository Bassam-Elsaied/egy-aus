import Head from 'next/head';
import Script from 'next/script';


export default function Home() {
  
  return (
    <>
      <Head><title>المصرية الأسترالية للأسمدة والمخصبات</title></Head>
      <header className="shell nav">
      <a className="brand" href="#home">
      <img className="mark" id="brand-logo" src="logo.webp" alt="" />
      <span>
      <span id="brand-name">المصرية الأسترالية</span>
      <small id="brand-tagline">للأسمدة والمخصبات</small>
      </span>
      </a>
      <nav aria-label="التنقل الرئيسي">
      <a href="#home">الرئيسية</a>
      <a href="#shop" id="shop-nav">المتجر</a>
      <a href="#about" id="about-nav">عن الشركة</a>
      <a href="#plant-doctor" id="plant-nav">تشخيص النبات</a>
      </nav>
      <button className="basket" id="open-cart">طلباتي <span id="count">٠</span>
      </button>
      </header>
      <main id="home">
      <section id="hero-section" className="hero" aria-labelledby="headline">
      <div className="shell hero-inner">
      <div>
      <p className="eyebrow" id="hero-brand">المصرية الأسترالية للأسمدة والمخصبات</p>
      <h1 id="headline">
      <span id="hero-headline">تغذية النبات</span>
      <br />
      <em id="hero-accent">تبدأ من الأرض</em>
      </h1>
      <p className="intro" id="hero-intro">تعرّف على الشركة واستكشف متجر المركبات الزراعية والأسمدة ومخصبات التربة.</p>
      <a id="shop-cta" className="primary" href="#shop">تصفّح المتجر</a>
      </div>
      </div>
      </section>
      <section className="shell shop" id="shop" aria-labelledby="shop-heading">
      <div className="section-head">
      <div>
      <p className="eyebrow">المتجر</p>
      <h2 id="shop-heading">المركبات الزراعية</h2>
      </div>
      <p className="demo" id="product-count">١٤ مركبًا من كتالوج الشركة</p>
      </div>
      <div className="toolbar">
      <label className="search">
      <span>بحث</span>
      <input id="search" type="search" placeholder="ابحث باسم المركب" />
      </label>
      <label className="filter">
      <span>التصنيف</span>
      <select id="filter">
      <option value="">كل التصنيفات</option>
      </select>
      </label>
      </div>
      <div className="grid" id="products">
      </div>
      <p id="empty" hidden>مفيش مركبات مطابقة للبحث.</p>
      </section>
      <section className="shell tool-card" id="plant-doctor">
      <div>
      <h2 id="doctor-title">شخّص نباتك من صورة</h2>
      <p id="doctor-intro">ارفع صورة ورقة النبات وهيقترح النموذج أقرب حالة من الصور اللي اتدرّب عليها.</p>
      </div>
      <a className="primary" id="tool-link" href="/plant-doctor">ابدأ تشخيص النبات</a>
      </section>
      <section className="about" id="about">
      <div className="shell about-inner">
      <div>
      <p className="eyebrow">عن الشركة</p>
      <h2 id="about-title">المصرية الأسترالية<br />للأسمدة والمخصبات</h2>
      </div>
      <div>
      <p id="about-copy">يشمل غرض الشركة المعلن خلط وتعبئة الأسمدة الزراعية ومخصبات التربة والمبيدات الزراعية وتجارتها.</p>
      <a href="https://www.itda.gov.eg/CRM/866/CRA77.pdf#page=127" target="_blank" rel="noopener">اطّلع على إعلان السجل التجاري</a>
      <p id="site-address" hidden>
      </p>
      <div className="contact-links">
      <a id="site-phone" href="tel:+201114655541">اتصل بالشركة</a>
      <a id="site-email" href="mailto:m.elshazly@egy-aus.com">راسل الشركة</a>
      </div>
      </div>
      </div>
      </section>
      <div className="shell custom-content" id="custom-content">
      </div>
      </main>
      <footer className="shell">
      <span id="site-footer">المصرية الأسترالية للأسمدة والمخصبات</span>
      <a href="https://ens.eg/ar" target="_blank" rel="noopener noreferrer">تم تطوير الموقع بواسطة ENS</a>
      <a href="/admin">لوحة الإدارة</a>
      <a href="#home">أعلى الصفحة</a>
      </footer>
      <dialog id="cart" aria-labelledby="cart-title">
      <div className="cart-head">
      <h2 id="cart-title">طلب المركبات</h2>
      <button type="button" id="close-cart" aria-label="إغلاق السلة">×</button>
      </div>
      <div id="cart-items">
      </div>
      <div className="total">
      <span>إجمالي المنتجات</span>
      <strong id="total">
      </strong>
      </div>
      <a className="primary" id="quote" hidden>افتح الطلب في البريد</a>
      </dialog>
      <p className="sr" role="status" id="status">
      </p>
      <Script src="/store.js" type="module" strategy="afterInteractive" />
    </>
  );
}
