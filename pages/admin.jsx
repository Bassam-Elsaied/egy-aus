import Head from 'next/head';
import Script from 'next/script';
import { authorized } from '../lib/auth';

export function getServerSideProps({req,res}) {
  res.setHeader('Cache-Control','private, no-store');
  if (authorized(req)) return {props:{allowed:true}};
  res.statusCode=401;
  res.setHeader('WWW-Authenticate','Basic realm="EgyAus Admin"');
  return {props:{allowed:false}};
}

export default function Admin({allowed}) {
  if (!allowed) return <p>يلزم تسجيل الدخول لإدارة الموقع.</p>;
  return (
    <>
      <Head><title>لوحة إدارة المصرية الأسترالية</title></Head>
      <header className="shell nav">
      <a className="brand" href="/">المصرية الأسترالية</a>
      <a className="basket" href="/">عرض الموقع</a>
      </header>
      <main className="shell admin">
      <h1>لوحة الإدارة</h1>
      <p id="feedback" role="status">جاري تحميل المحتوى…</p>
      <form id="editor" hidden>
      <nav className="admin-nav" aria-label="أقسام لوحة الإدارة">
      <a href="#identity">الهوية والرئيسية</a>
      <a href="#store-edit">المتجر</a>
      <a href="#about-edit">الشركة والتواصل</a>
      <a href="#doctor-edit">التشخيص</a>
      <a href="#blocks-edit">أقسام إضافية</a>
      </nav>
      <section className="editor-panel" id="identity">
      <h2>الهوية والصفحة الرئيسية</h2>
      <div className="editor-grid">
      <label>اسم الشركة<input name="brand" type="text" maxLength="100" required />
      </label>
      <label>السطر التعريفي<input name="tagline" type="text" maxLength="100" required />
      </label>
      <label>صورة الشعار<input name="logo" type="text" maxLength="1200" required />
      </label>
      <label>العنوان الرئيسي<input name="headline" type="text" maxLength="120" required />
      </label>
      <label>السطر الثاني<input name="accent" type="text" maxLength="120" required />
      </label>
      <label>مقدمة الموقع<textarea name="intro" maxLength="600" required>
      </textarea>
      </label>
      <label>صورة الغلاف<input name="heroImage" type="text" maxLength="1200" required />
      </label>
      <label>نص زر المتجر<input name="heroButton" type="text" maxLength="50" required />
      </label>
      <label>نص تذييل الموقع<input name="footer" type="text" maxLength="180" required />
      </label>
      </div>
      <p>استخدم رابط HTTPS للشعار وصورة الغلاف. الصور الحالية هي logo.webp وfields.webp.</p>
      </section>
      <section className="editor-panel" id="store-edit">
      <div className="cart-head">
      <h2>المتجر والمنتجات</h2>
      <button className="basket" type="button" id="add-product">إضافة مركب</button>
      </div>
      <div className="editor-grid">
      <label>عنوان المتجر<input name="shopTitle" type="text" maxLength="100" required />
      </label>
      </div>
      <label className="admin-toggle">
      <input type="checkbox" name="showShop" /> إظهار المتجر والسلة</label>
      <div id="rows">
      </div>
      </section>
      <section className="editor-panel" id="about-edit">
      <h2>عن الشركة والتواصل</h2>
      <div className="editor-grid">
      <label>عنوان قسم الشركة<input name="aboutTitle" type="text" maxLength="100" required />
      </label>
      <label>نبذة عن الشركة<textarea name="about" maxLength="2500" required>
      </textarea>
      </label>
      <label>رقم التواصل<input name="phone" type="tel" maxLength="28" required />
      </label>
      <label>البريد الإلكتروني للطلبات<input name="email" type="email" maxLength="160" required />
      </label>
      <label>العنوان<textarea name="address" maxLength="300">
      </textarea>
      </label>
      </div>
      <label className="admin-toggle">
      <input type="checkbox" name="showAbout" /> إظهار نبذة الشركة وبيانات التواصل</label>
      </section>
      <section className="editor-panel" id="doctor-edit">
      <h2>أداة تشخيص النبات</h2>
      <div className="editor-grid">
      <label>عنوان قسم التشخيص<input name="doctorTitle" type="text" maxLength="100" required />
      </label>
      <label>وصف أداة التشخيص<textarea name="doctorIntro" maxLength="600" required>
      </textarea>
      </label>
      <label>نص زر التشخيص<input name="doctorButton" type="text" maxLength="60" required />
      </label>
      </div>
      <label className="admin-toggle">
      <input type="checkbox" name="showDoctor" /> إتاحة أداة التشخيص</label>
      </section>
      <section className="editor-panel" id="blocks-edit">
      <div className="cart-head">
      <h2>أقسام إضافية في الصفحة الرئيسية</h2>
      <button className="basket" type="button" id="add-block">إضافة قسم</button>
      </div>
      <div id="blocks">
      </div>
      </section>
      <div className="admin-actions">
      <button className="primary publish" type="submit">حفظ ونشر التعديلات</button>
      <a className="basket" href="/">عرض الموقع</a>
      </div>
      </form>
      </main>
      <Script src="/admin.js" type="module" strategy="afterInteractive" />
    </>
  );
}
