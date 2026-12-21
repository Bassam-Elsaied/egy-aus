const siteDefaults = {"brand":"المصرية الأسترالية","tagline":"للأسمدة والمخصبات","shopTitle":"المركبات الزراعية","heroButton":"تصفّح المتجر","heroImage":"fields.webp","logo":"logo.webp","aboutTitle":"عن الشركة","phone":"+201114655541","email":"m.elshazly@egy-aus.com","address":"","doctorTitle":"شخّص نباتك من صورة","doctorIntro":"ارفع صورة ورقة النبات وهيقترح النموذج أقرب حالة من الصور اللي اتدرّب عليها.","doctorButton":"ابدأ تشخيص النبات","footer":"المصرية الأسترالية للأسمدة والمخصبات","showShop":true,"showAbout":true,"showDoctor":true,"blocks":[]};
const text = (value,n) => typeof value==='string' && value.trim() && value.length<=n;
const https = value => typeof value==='string' && /^https:\/\/[^\s<>"']+$/i.test(value);
const image = value => typeof value==='string' && (/^product-\d+\.webp$/.test(value) || ['logo.webp','fields.webp'].includes(value) || (value.length<1200 && https(value)) || /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]{1,125000}$/.test(value));
export function valid(value) {
  if (!value || !Array.isArray(value.products) || value.products.length>120 || !text(value.headline,120) || !text(value.accent,120) || !text(value.intro,600) || !text(value.about,2500) || (value.tool && (!https(value.tool)||value.tool.length>1200))) return false;
  for (const [key, fallback] of Object.entries(siteDefaults)) {
    if (key === 'blocks' || value[key] === undefined) continue;
    if (typeof value[key] !== typeof fallback) return false;
    if (typeof fallback === 'string' && value[key].length>1200) return false;
  }
  if ((value.logo!==undefined&&!image(value.logo)) || (value.heroImage!==undefined&&!image(value.heroImage))) return false;
  if (value.email!==undefined&&!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(value.email)) return false;
  if (value.phone!==undefined&&!/^\+?[0-9 ()-]{6,28}$/.test(value.phone)) return false;
  if (value.blocks!==undefined && (!Array.isArray(value.blocks) || value.blocks.length>24 || !value.blocks.every(b=>b&&text(b.title,120)&&text(b.body,2200)&&typeof b.url==='string'&&(!b.url||(b.url.length<=1200&&https(b.url)))&&typeof b.link==='string'&&b.link.length<=80))) return false;
  const ids = new Set();
  for (const p of value.products) {
    if (!p || typeof p.id!=='string' || !/^[a-z0-9-]{1,48}$/.test(p.id) || ids.has(p.id) || !text(p.name,140) || typeof p.en!=='string' || p.en.length>140 || !text(p.category,100) || !image(p.img) || !Number.isFinite(p.price) || p.price<0 || p.price>10000000) return false;
    if (p.hidden!==undefined && typeof p.hidden!=='boolean') return false;
    if (p.description!==undefined && (typeof p.description!=='string' || p.description.length>500)) return false;
    ids.add(p.id);
  }
  return true;
}
