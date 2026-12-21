import Head from 'next/head';
import Script from 'next/script';
import { load } from '../lib/content';

export function getServerSideProps() {
  if (!load().content.showDoctor) return {redirect:{destination:'/',permanent:false}};
  return {props:{}};
}

export default function PlantDoctor() {
  
  return (
    <>
      <Head><title>تشخيص النبات | المصرية الأسترالية</title></Head>
      <header className="shell nav">
      <a className="brand" href="/">
      <img className="mark" src="/logo.webp" alt="" />المصرية الأسترالية</a>
      <a className="basket" href="/">العودة للموقع</a>
      </header>
      <main className="shell admin">
      <p className="eyebrow">المصرية الأسترالية للأسمدة والمخصبات</p>
      <h1>شخّص نباتك من صورة</h1>
      <div className="diagnosis-layout">
      <form className="editor-panel diagnosis-form" id="diagnosis">
      <label htmlFor="photo">اختار صورة النبات</label>
      <input id="photo" type="file" accept="image/jpeg,image/png,image/webp" required />
      <img id="preview" alt="معاينة صورة النبات" hidden />
      <p>ارفع صورة واضحة من غير ما تكتب اسم النبات. الفحص بيبدأ تلقائيًا على جهازك. أول مرة بيحتاج إنترنت لتنزيل النموذج وقد يستغرق دقائق.</p>
      <p id="diagnosis-status" role="status">
      </p>
      <progress id="scan-progress" hidden aria-label="تقدّم الفحص" style={{width:"100%",accentColor:"#176441"}}>
      </progress>
      <details>
      <summary>تحديد الجزء أو المحصول يدويًا (اختياري)</summary>
      <label htmlFor="part">الجزء المصوّر</label>
      <select id="part">
      <option value="auto">تلقائي</option>
      <option value="leaf">ورقة النبات</option>
      <option value="root">جذور النبات</option>
      </select>
      <label htmlFor="plant-name">اسم المحصول (اختياري)</label>
      <input id="plant-name" autoComplete="off" placeholder="مثال: طماطم" maxLength="50" aria-describedby="plant-help" />
      <p id="plant-help">ممكن تسيب الاسم فاضي. لو كتبته بعد اختيار الصورة، اضغط «إعادة الفحص».</p>
      </details>
      <button className="primary publish">إعادة الفحص</button>
      </form>
      <section className="editor-panel diagnosis-output" id="diagnosis-result" hidden>
      <h2>أقرب نتيجة</h2>
      <p id="diagnosis-summary">
      </p>
      <ul id="diagnosis-causes">
      </ul>
      <p id="diagnosis-followup">
      </p>
      <p id="leaf-note">درجة النموذج بتقيس تطابق الصورة مع الحالات اللي اتدرّب عليها. النتيجة تقدير مبدئي.</p>
      </section>
      </div>
      <p>الأداة بتفحص الحالات اللي اتدرّب عليها النموذج في محاصيل زراعية منها الطماطم والبطاطس والفلفل والذرة والعنب. <a href="https://huggingface.co/onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX" target="_blank" rel="noopener noreferrer">عن النموذج</a>
      </p>
      <section className="editor-panel">
      <h2>فحص الحشرات والأكاروسات</h2>
      <p>الفحص التجريبي بيقارن الصورة بصور المنّ وأبو العيد والأكاروسات العنكبوتية. صوّر الحشرة بوضوح في وسط الصورة. <a href="/credits.json" target="_blank" rel="noopener">مصادر صور iNaturalist وحقوقها</a>
      </p>
      <h2>فحص أوراق الفاصوليا والقمح والأرز</h2>
      <p>
      <strong>الفاصوليا</strong> · الصدأ والتبقّع الزاوي وورقة تبدو سليمة. اتدرّب الفحص على <a href="https://huggingface.co/datasets/AI-Lab-Makerere/beans" target="_blank" rel="noopener noreferrer">صور جامعة ماكيريري من أوغندا</a>. الدقة في حقول مصر لسه محتاجة تقييم.</p>
      <p>
      <strong>القمح</strong> · الصدأ الأصفر، الصدأ البني، وورقة تبدو سليمة.</p>
      <p>
      <strong>الأرز</strong> · لفحة الأوراق، التبقّع البني، وورقة تبدو سليمة.</p>
      <p>لو الأعراض من حالة تانية، النتيجة ممكن تكون غير كافية. <a href="https://huggingface.co/wambugu71/crop_leaf_diseases_vit_onnx" target="_blank" rel="noopener noreferrer">مصدر النموذج</a>
      </p>
      <p>لأعراض الأمراض الأخرى، راجع <a href="https://agricultureegypt.com/Agenda/" target="_blank" rel="noopener noreferrer">الأجندة الزراعية</a>.</p>
      </section>
      </main>
      <Script src="/doctor.js" type="module" strategy="afterInteractive" />
    </>
  );
}
