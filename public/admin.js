const form = document.querySelector('#editor');
const rows = document.querySelector('#rows');
const status = document.querySelector('#feedback');
let revision;
const fields = ["brand","tagline","logo","headline","accent","intro","heroImage","heroButton","shopTitle","aboutTitle","about","phone","email","address","doctorTitle","doctorIntro","doctorButton","footer"];
const toggles=["showShop","showAbout","showDoctor"];
const blocks=document.querySelector('#blocks');
function productRow(p) {
  const box = document.createElement('details');
  box.className='editor-product';
  box.dataset.id=p.id;
  box.innerHTML='<summary></summary><div class="editor-grid"><label>الاسم بالعربي<input name="name" required maxlength="140"></label><label>الاسم بالإنجليزي<input name="en" maxlength="140" dir="ltr"></label><label>التصنيف<input name="category" required maxlength="100"></label><label>السعر بالجنيه<input name="price" type="number" min="0" max="10000000" step="0.01" required></label><label>وصف المنتج<textarea name="description" maxlength="500"></textarea></label><label>رابط الصورة<input name="img" required></label><label>أو ارفع صورة<input name="upload" type="file" accept="image/*"></label></div><label class="admin-toggle"><input name="hidden" type="checkbox"> إخفاء من المتجر</label><img class="editor-image" alt="معاينة الصورة"><button type="button" class="basket remove">حذف المركب</button>';
  const get = name => box.querySelector('[name='+name+']');
  for (const name of ['name','en','category','price','img','description']) get(name).value=p[name]??'';
  get('hidden').checked=Boolean(p.hidden);
  const summary=box.querySelector('summary');
  const preview=box.querySelector('img');
  const refresh=()=>{ summary.textContent=get('name').value||'مركب جديد'; const src=get('img').value; if (/^(https:\/\/|data:image\/|product-\d+\.webp$|logo\.webp$)/.test(src)) preview.src=src; else preview.removeAttribute('src'); };
  get('name').addEventListener('input',refresh);
  get('img').addEventListener('change',refresh);
  get('upload').addEventListener('change',async()=>{
    const file=get('upload').files[0];
    if(!file) return;
    try {
      const photo=await createImageBitmap(file);
      const size=Math.min(1,480/Math.max(photo.width,photo.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(photo.width*size));canvas.height=Math.max(1,Math.round(photo.height*size));
      canvas.getContext('2d').drawImage(photo,0,0,canvas.width,canvas.height);
      photo.close();
      get('img').value=canvas.toDataURL('image/webp',0.74);
      refresh();
    } catch { status.textContent='تعذر قراءة الصورة. جرّب ملف JPG أو PNG.'; }
  });
  box.querySelector('.remove').addEventListener('click',()=>{ if(confirm('حذف المركب من التعديلات؟')) box.remove(); });
  refresh();
  rows.append(box);
  return box;
}
function blockRow(block={}) {
  const box=document.createElement('details');
  box.className='editor-product';
  box.innerHTML='<summary></summary><div class="editor-grid"><label>العنوان<input name="title" maxlength="120" required></label><label>المحتوى<textarea name="body" maxlength="2200" required></textarea></label><label>رابط اختياري<input name="url" type="url" maxlength="1200" dir="ltr"></label><label>نص الرابط<input name="link" maxlength="80"></label></div><button type="button" class="basket move-up">تحريك للأعلى</button> <button type="button" class="basket remove">حذف القسم</button>';
  const get=n=>box.querySelector('[name='+n+']');
  for(const key of ['title','body','url','link']) get(key).value=block[key]||'';
  const update=()=>{box.querySelector('summary').textContent=get('title').value||'قسم جديد';};
  get('title').addEventListener('input',update);
  box.querySelector('.move-up').addEventListener('click',()=>{if(box.previousElementSibling) blocks.insertBefore(box,box.previousElementSibling);});
  box.querySelector('.remove').addEventListener('click',()=>{if(confirm('حذف القسم من التعديلات؟')) box.remove();});
  update();
  blocks.append(box);
  return box;
}
document.querySelector('#add-block').addEventListener('click',()=>{
  const box=blockRow();box.open=true;box.querySelector('input').focus();
});
async function start() {
  try {
    const response=await fetch('/api/content');
    if(!response.ok) throw Error('تعذر تحميل البيانات.');
    const data=await response.json();
    revision=data.revision;
    for(const field of fields) form.elements[field].value=data.content[field]||'';
    for(const key of toggles) form.elements[key].checked=data.content[key];
    for(const p of data.content.products) productRow(p);
    for(const block of data.content.blocks) blockRow(block);
    form.hidden=false;
    status.textContent='';
  } catch(e) { status.textContent=e.message; }
}
document.querySelector('#add-product').addEventListener('click',()=>{
  const box=productRow({id:crypto.randomUUID(),img:'logo.webp'});box.open=true;box.querySelector('input').focus();
});
form.addEventListener('invalid',event=>{const box=event.target.closest('details');if(box) box.open=true;},true);
form.addEventListener('submit',async event=>{
  event.preventDefault();
  const button=form.querySelector('[type=submit]');
  button.disabled=true;
  status.textContent='جاري الحفظ…';
  const content=Object.fromEntries(fields.map(field=>[field,form.elements[field].value.trim()]));
  for(const key of toggles) content[key]=form.elements[key].checked;
  content.blocks=[...blocks.children].map(box=>Object.fromEntries(['title','body','url','link'].map(key=>[key,box.querySelector('[name='+key+']').value.trim()])));
  content.products=[...rows.children].map(box=>{
    const get=name=>box.querySelector('[name='+name+']').value.trim();
    return {id:box.dataset.id,name:get('name'),en:get('en'),category:get('category'),price:Number(get('price')),img:get('img'),description:get('description'),hidden:box.querySelector('[name=hidden]').checked};
  });
  try {
    const response=await fetch('/api/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({revision,content})});
    const result=await response.json();
    if(!response.ok) throw Error(result.error);
    revision=result.revision;
    status.textContent='اتحفظت التعديلات واتنشرت على الموقع.';
  } catch(e) {status.textContent=e.message||'تعذر حفظ التعديلات.';}
  finally {button.disabled=false;}
});
start();
