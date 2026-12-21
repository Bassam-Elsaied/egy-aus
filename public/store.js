let products = [
  {
    "id": "p1",
    "name": "إيه يو هيوماتك",
    "en": "AU Humatek",
    "category": "الأحماض العضوية",
    "img": "product-1.webp",
    "price": 175
  },
  {
    "id": "p2",
    "name": "إيه يو كوركت سويل",
    "en": "AU Correct Soil",
    "category": "تغذية التربة",
    "img": "product-2.webp",
    "price": 350
  },
  {
    "id": "p3",
    "name": "إيه يو ماجيك برو",
    "en": "AU MAGIC PRO",
    "category": "تغذية متكاملة",
    "img": "product-3.webp",
    "price": 400
  },
  {
    "id": "p4",
    "name": "إيه يو فيتا ماكس",
    "en": "AU VITA MAX",
    "category": "تغذية وتنشيط النمو",
    "img": "product-4.webp",
    "price": 350
  },
  {
    "id": "p5",
    "name": "توب فيرتي",
    "en": "TOP Ferti",
    "category": "مستخلصات بحرية",
    "img": "product-5.webp",
    "price": 400
  },
  {
    "id": "p6",
    "name": "إيه يو مالتي جرو",
    "en": "AU MULTA GROW",
    "category": "تغذية وتنشيط النمو",
    "img": "product-6.webp",
    "price": 375
  },
  {
    "id": "p7",
    "name": "إيه يو هاي بوتاسيوم",
    "en": "AU High Potassium",
    "category": "تغذية معدنية",
    "img": "product-7.webp",
    "price": 350
  },
  {
    "id": "p8",
    "name": "إيه يو هاي بروتكشن",
    "en": "AU High Protection",
    "category": "تغذية معدنية",
    "img": "product-8.webp",
    "price": 350
  },
  {
    "id": "p9",
    "name": "إيه يو نيترو باور",
    "en": "A.U Nitro Power",
    "category": "مكونات طبيعية",
    "img": "product-9.webp",
    "price": 500
  },
  {
    "id": "p10",
    "name": "ماجيك سوبر أمينو",
    "en": "MAGIC SUPER AMINO",
    "category": "أحماض أمينية",
    "img": "product-10.webp",
    "price": 300
  },
  {
    "id": "p11",
    "name": "إيه يو زنك",
    "en": "A.U Zinc",
    "category": "تغذية معدنية",
    "img": "product-11.webp",
    "price": 250
  },
  {
    "id": "p12",
    "name": "إيه يو فوسفو بوتاس",
    "en": "A.U Phospho Potas",
    "category": "تغذية معدنية",
    "img": "product-12.webp",
    "price": 400
  },
  {
    "id": "p13",
    "name": "إيه يو كال بورو",
    "en": "A.U Cal Boro",
    "category": "تغذية معدنية",
    "img": "product-13.webp",
    "price": 300
  },
  {
    "id": "p14",
    "name": "إيه يو فيرتي بودر",
    "en": "A.U Fairy Powder",
    "category": "مستخلصات بحرية",
    "img": "product-14.webp",
    "price": 125
  }
];
const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('ar-EG');
const money = value => number.format(value) + ' جنيه مصري';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let orderEmail='m.elshazly@egy-aus.com';
const key = 'egy-aus-quote';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const cart = {};
for (const p of products) {
  if (Number.isSafeInteger(saved[p.id]) && saved[p.id] > 0) cart[p.id] = saved[p.id];
}
const filter = byId('filter');
function showFilters() {
  filter.length = 1;
  for (const category of new Set(products.map(p => p.category))) filter.add(new Option(category,category));
}
showFilters();
function showProducts() {
  const query = byId('search').value.trim().toLowerCase();
  const matches = products.filter(p =>
    (p.name + ' ' + p.en).toLowerCase().includes(query) && (!filter.value || p.category === filter.value)
  );
  byId('products').innerHTML = matches.map(p =>
    '<article class="product"><div class="product-visual"><img loading="lazy" src="' + escapeHtml(p.img) + 
    '" alt=""></div><div class="product-body"><p class="category">' + escapeHtml(p.category) + 
    '</p><h3>' + escapeHtml(p.name) +  '</h3><p class="product-en" dir="ltr">' + escapeHtml(p.en) + 
    '</p>' + (p.description ? '<p class="product-description">' + escapeHtml(p.description) + '</p>' : '') + '<div class="product-bottom"><strong>' + money(p.price) + '</strong><button class="add" data-add="' + p.id +
    '" aria-label="أضف ' + escapeHtml(p.name) +  ' للطلب">أضف للطلب</button></div></div></article>'
  ).join('');
  byId('empty').hidden = matches.length > 0;
}
function showCart() {
  const selected = products.filter(p => cart[p.id]);
  const quantity = selected.reduce((sum, p) => sum + cart[p.id], 0);
  const total = selected.reduce((sum, p) => sum + p.price * cart[p.id], 0);
  byId('total').textContent = money(total);
  byId('count').textContent = number.format(quantity);
  byId('cart-items').innerHTML = selected.map(p =>
    '<div class="cart-row"><div><strong>' + escapeHtml(p.name) +  '</strong><br>' + money(p.price * cart[p.id]) + '</div><div class="quantity"><button data-adjust="-1" data-id="' + p.id +
    '" aria-label="تقليل كمية ' + escapeHtml(p.name) +  '">−</button><b>' + number.format(cart[p.id]) +
    '</b><button data-adjust="1" data-id="' + p.id + '" aria-label="زيادة كمية ' + escapeHtml(p.name) +  '">+</button></div></div>'
  ).join('') || '<p>أضف مركبًا من المتجر لتجهيز طلبك.</p>';
  const body = ['مرحبًا، أود تأكيد توفر المركبات التالية قبل الطلب:', '',
    ...selected.map(p => p.name + ' (' + escapeHtml(p.en) +  ') — الكمية: ' + cart[p.id] + ' — ' + money(p.price * cart[p.id])), '', 'إجمالي المنتجات: ' + money(total)].join('\n');
  const quote = byId('quote');
  quote.hidden = !selected.length;
  quote.href = 'mailto:'+orderEmail+'?subject=' + encodeURIComponent('طلب مركبات زراعية') + '&body=' + encodeURIComponent(body);
}
function changeQuantity(id, change) {
  const amount = (cart[id] || 0) + change;
  if (amount > 0) cart[id] = amount;
  else delete cart[id];
  try { localStorage.setItem(key, JSON.stringify(cart)); } catch {}
  showCart();
}
byId('search').addEventListener('input', showProducts);
filter.addEventListener('change', showProducts);
byId('products').addEventListener('click', event => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  changeQuantity(button.dataset.add, 1);
  byId('status').textContent = 'تم تحديث الطلب. عدد القطع ' + byId('count').textContent;
  const original = button.querySelector('[aria-hidden]');
  if (original) return;
  const label = document.createElement('span');
  label.setAttribute('aria-hidden','true');
  label.textContent = ' ✓';
  button.append(label);
  setTimeout(() => label.remove(), 1000);
});
byId('cart-items').addEventListener('click', event => {
  const button = event.target.closest('[data-adjust]');
  if (!button) return;
  const {id,adjust} = button.dataset;
  changeQuantity(id, Number(adjust));
  const updated = byId('cart-items').querySelector('[data-id="' + id + '"][data-adjust="' + adjust + '"]');
  (updated || byId('close-cart')).focus();
});
byId('open-cart').addEventListener('click', () => byId('cart').showModal());
byId('close-cart').addEventListener('click', () => byId('cart').close());
showProducts();
showCart();

fetch('/api/content').then(response => response.ok ? response.json() : null).then(data => {
  if (!data) return;
  const c = data.content;
  products = c.products.filter(p=>!p.hidden);
  orderEmail=c.email;
  document.title=c.brand+' '+c.tagline;
  for(const [id,key] of Object.entries({'brand-name':'brand','brand-tagline':'tagline','shop-heading':'shopTitle','shop-cta':'heroButton','doctor-title':'doctorTitle','doctor-intro':'doctorIntro','tool-link':'doctorButton','site-footer':'footer','site-address':'address'})) byId(id).textContent=c[key];
  byId('hero-brand').textContent=document.title;
  if(c.aboutTitle!=='عن الشركة') byId('about-title').textContent=c.aboutTitle;
  byId('brand-logo').src=c.logo;
  if(c.heroImage!=='fields.webp') byId('hero-section').style.backgroundImage='linear-gradient(270deg,#10271ff7 4%,#112c21cc 40%,#132e2250 80%),url('+JSON.stringify(c.heroImage)+')';
  byId('site-phone').href='tel:'+c.phone.replace(/[^+0-9]/g,'');
  byId('site-email').href='mailto:'+c.email;
  byId('site-address').hidden=!c.address;
  for(const [ids,enabled] of [[['shop','shop-nav','shop-cta','open-cart'],c.showShop],[['about','about-nav'],c.showAbout],[['plant-doctor','plant-nav'],c.showDoctor]]) {
    for(const id of ids) byId(id).hidden=!enabled;
  }
  if(!c.showShop && byId('cart').open) byId('cart').close();
  byId('custom-content').replaceChildren(...c.blocks.map(block=>{
    const section=document.createElement('section');
    section.className='editor-panel';
    const heading=document.createElement('h2');
    const body=document.createElement('p');
    heading.textContent=block.title;
    body.textContent=block.body;
    section.append(heading,body);
    if(block.url) {
      const link=document.createElement('a');
      link.className='basket';
      link.href=block.url;
      link.textContent=block.link||'عرض التفاصيل';
      section.append(link);
    }
    return section;
  }));
  for (const p of products) if (Number.isSafeInteger(saved[p.id]) && saved[p.id]>0 && !Object.hasOwn(cart,p.id)) cart[p.id]=saved[p.id];
  byId('hero-headline').textContent=c.headline;
  byId('hero-accent').textContent=c.accent;
  byId('hero-intro').textContent=c.intro;
  byId('about-copy').textContent=c.about;
  byId('product-count').textContent=number.format(products.length)+' مركبًا';
  showFilters();showProducts();showCart();
}).catch(() => {});
