const modelId='onnx-community/mobilenet_v2_1.0_224-plant-disease-identification-ONNX';
const revision='95110a1ffcc188d1b5a36524d52e303e40c2403d';
const arabic=["جرب التفاح","العفن الأسود في التفاح","صدأ التفاح","ورقة تفاح تبدو سليمة","ورقة توت أزرق تبدو سليمة","البياض الدقيقي في الكرز","ورقة كرز تبدو سليمة","تبقّع الأوراق الرمادي في الذرة","الصدأ العادي في الذرة","لفحة الأوراق الشمالية في الذرة","ورقة ذرة تبدو سليمة","العفن الأسود في العنب","مرض الإسكا في العنب","تبقّع أوراق العنب","ورقة عنب تبدو سليمة","اخضرار الحمضيات في البرتقال","التبقّع البكتيري في الخوخ","ورقة خوخ تبدو سليمة","التبقّع البكتيري في الفلفل الحلو","ورقة فلفل حلو تبدو سليمة","اللفحة المبكرة في البطاطس","اللفحة المتأخرة في البطاطس","ورقة بطاطس تبدو سليمة","ورقة توت العليق تبدو سليمة","ورقة فول صويا تبدو سليمة","البياض الدقيقي في القرع","لفحة أوراق الفراولة","ورقة فراولة تبدو سليمة","التبقّع البكتيري في الطماطم","اللفحة المبكرة في الطماطم","اللفحة المتأخرة في الطماطم","عفن أوراق الطماطم","تبقّع السبتوريا في الطماطم","حلم العنكبوت في الطماطم","التبقّع الحلقي في الطماطم","فيروس تجعّد الأوراق الأصفر في الطماطم","فيروس موزاييك الطماطم","ورقة طماطم تبدو سليمة"];
const form=document.querySelector('#diagnosis');
const file=document.querySelector('#photo');
const preview=document.querySelector('#preview');
const status=document.querySelector('#diagnosis-status');
const result=document.querySelector('#diagnosis-result');
let url;
let engine;
const cropGroups = [
  ['قمح',['wheat','حنطة','قمح بلدي'],10,12,'grain'], ['أرز',['رز','rice','أرز بلدي'],7,9,'grain'],
  ['طماطم',['بندورة','tomato','طماطم بلدي'],28,37], ['بطاطس',['potato','بطاطس عادية'],20,22],
  ['فلفل حلو',['فلفل','فلفل رومي','pepper','bell pepper'],18,19],
  ['ذرة',['ذرة شامية','ذرة صفراء','ذرة بيضاء','درة','corn','maize'],7,10], ['عنب',['grape'],11,14],
  ['تفاح',['apple'],0,3], ['برتقال',['orange'],15,15],
  ['خوخ',['peach'],16,17], ['كرز',['cherry'],5,6],
  ['فراولة',['فريز','strawberry'],26,27], ['قرع',['كوسة','يقطين','squash'],25,25],
  ['توت أزرق',['blueberry'],4,4], ['توت العليق',['رازبيري','raspberry'],23,23],
  ['فول صويا',['فول الصويا','صويا','soybean'],24,24]
];
const cropInput=document.querySelector('#plant-name');
const normalizeCrop=value=>value.trim().toLowerCase().replace(/[أإآ]/g,'ا').replace(/ـ/g,'').replace(/[ً-ْ]/g,'').replace(/^ال/,'').replace(/\s+/g,' ');
function findCrop(value) {
  const name=normalizeCrop(value);
  return cropGroups.find(([crop,aliases])=>[crop,...aliases].some(alias=>normalizeCrop(alias)===name));
}
cropInput.addEventListener('input',()=>{
  cropInput.setCustomValidity('');
  result.hidden=true;
  status.textContent='';
});

file.addEventListener('change',()=>{
  if(url) URL.revokeObjectURL(url);
  url=file.files[0]?URL.createObjectURL(file.files[0]):null;
  preview.hidden=!url;
  if(url) preview.src=url;
  else preview.removeAttribute('src');
  result.hidden=true;
  status.textContent='';
  if(file.files[0]) form.requestSubmit();
});
async function getEngine(){
  if(!engine) {
    engine=(async()=>{
      const {pipeline,RawImage,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      const classifier=await pipeline('image-classification',modelId,{revision,device:'wasm',dtype:'fp32',progress_callback:trackDownload});
      return {classifier,RawImage};
    })().catch(error=>{engine=undefined;throw error;});
  }
  return engine;
}
async function prepare(photo,RawImage){
  const bitmap=await createImageBitmap(photo);
  try {
    if(Math.min(bitmap.width,bitmap.height)<80) throw Error('اختار صورة أوضح وأكبر للجزء المصوّر.');
    const scale=Math.min(1,650/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(bitmap.width*scale);
    canvas.height=Math.round(bitmap.height*scale);
    const context=canvas.getContext('2d');
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const pixels=context.getImageData(0,0,canvas.width,canvas.height);
    return new RawImage(pixels.data,pixels.width,pixels.height,4);
  } finally {bitmap.close();}
}
const grainLabels = {
  Rice___Brown_Spot:'التبقّع البني في الأرز',
  Rice___Healthy:'ورقة أرز تبدو سليمة',
  Rice___Leaf_Blast:'لفحة أوراق الأرز',
  Wheat___Brown_Rust:'الصدأ البني (صدأ الأوراق) في القمح',
  Wheat___Healthy:'ورقة قمح تبدو سليمة',
  Wheat___Yellow_Rust:'الصدأ الأصفر في القمح'
};
const grainIds = {Rice___Brown_Spot:7,Rice___Healthy:8,Rice___Leaf_Blast:9,Wheat___Brown_Rust:10,Wheat___Healthy:11,Wheat___Yellow_Rust:12};
const grainModelUrl='https://huggingface.co/wambugu71/crop_leaf_diseases_vit_onnx/resolve/72c3499e00355c651b534bd5eb8b90f35f015da4/crop_leaf_diseases_vit.onnx';
let grainEngine;
function getGrainEngine(){
  if(!grainEngine) grainEngine=(async()=>{
    const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs');
    ort.env.wasm.numThreads=1;
    const session=await ort.InferenceSession.create(grainModelUrl,{executionProviders:['wasm']});
    return {ort,session};
  })().catch(error=>{grainEngine=undefined;throw error;});
  return grainEngine;
}
async function classifyGrain(photo){
  const {ort,session}=await getGrainEngine();
  const bitmap=await createImageBitmap(photo);
  const size=224;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  const context=canvas.getContext('2d');
  try{
    if(Math.min(bitmap.width,bitmap.height)<80) throw Error('اختار صورة أوضح وأكبر للجزء المصوّر.');
    context.fillStyle='#fff';
    context.fillRect(0,0,size,size);
    context.drawImage(bitmap,0,0,size,size);
  }finally{bitmap.close();}
  const pixels=context.getImageData(0,0,size,size).data;
  const plane=size*size;
  const data=new Float32Array(3*plane);
  for(let i=0;i<plane;i++){
    for(let c=0;c<3;c++) data[c*plane+i]=pixels[4*i+c]/127.5-1;
  }
  const input=new ort.Tensor('float32',data,[1,3,size,size]);
  const output=await session.run({[session.inputNames[0]]:input});
  const logits=Array.from(output[session.outputNames[0]].data);
  if(logits.length!==13||!logits.every(Number.isFinite)) throw Error('Unexpected grain model output');
  const byId=Object.fromEntries(Object.entries(grainIds).map(([label,id])=>[id,label]));
  const max=Math.max(...logits);
  const exp=logits.map(value=>Math.exp(value-max));
  const sum=exp.reduce((a,b)=>a+b,0);
  return exp.map((value,id)=>({label:byId[id]||'other-'+id,score:value/sum})).sort((a,b)=>b.score-a.score);
}

function showPredictions(allPredictions,config,crop,displayLabels=arabic){
  const [cropName,,min,max]=crop;
  const classId=item=>Number(config.label2id[item.label]);
  const matches=item=>classId(item)>=min&&classId(item)<=max;
  const predictions=allPredictions.filter(matches).slice(0,3);
  const top=allPredictions[0];
  const mismatch=top&&!matches(top)&&top.score>=0.65;
  if(mismatch) {
    document.querySelector('#diagnosis-summary').textContent='الصورة لا تتطابق بوضوح مع اسم النبات المختار ('+cropName+').';
    document.querySelector('#diagnosis-causes').replaceChildren();
    document.querySelector('#diagnosis-followup').textContent='راجع اسم النبات، أو اختار صورة أوضح لورقة واحدة من نفس المحصول.';
    result.hidden=false;
    return;
  }
  const [first,second]=predictions;
  const uncertain=!first||first.score<0.65||(second&&first.score-second.score<0.2);
  const label=item=>displayLabels[item.label]||displayLabels[config.label2id[item.label]]||item.label;
  document.querySelector('#diagnosis-summary').textContent=uncertain?'الصورة ما ادتش ترجيح كافي لحالة واحدة.':label(first);
  const rows=predictions.filter(item=>item.score>=0.12).map(item=>{
    const li=document.createElement('li');
    li.textContent=label(item)+' · درجة النموذج '+new Intl.NumberFormat('ar-EG',{style:'percent',maximumFractionDigits:0}).format(item.score);
    return li;
  });
  document.querySelector('#diagnosis-causes').replaceChildren(...rows);
  document.querySelector('#diagnosis-followup').textContent=uncertain?
    'جرّب صورة مقرّبة لورقة واحدة بخلفية بسيطة وإضاءة طبيعية، أو اعرض العينة على مهندس زراعي.':
    'لو الأعراض مستمرة أو بتنتشر، اعرض عينة من '+cropName+' على مهندس زراعي.';
  result.hidden=false;
}
async function describeLeaf(photo){
  showUncertain();
  document.querySelector('#leaf-note').hidden=true;
  const bitmap=await createImageBitmap(photo);
  const canvas=document.createElement('canvas');
  const side=160;
  canvas.width=canvas.height=side;
  const ctx=canvas.getContext('2d');
  try {ctx.drawImage(bitmap,0,0,side,side)} finally {bitmap.close()}
  const pixels=ctx.getImageData(0,0,side,side).data;
  // Count connected patches separately so scattered yellow pixels don't trigger the hint.
  const mask=new Uint8Array(side*side);
  let green=0;
  for(let i=0;i<mask.length;i++){
    const r=pixels[i*4], g=pixels[i*4+1], b=pixels[i*4+2];
    if(g>r*1.08 && g>b*1.25 && g>65) green++;
    if(r>170 && g>100 && r>=g && g>b*1.35 && r-b>75) mask[i]=1;
  }
  if(green<mask.length*.5)return;
  let largest=0;
  for(let i=0;i<mask.length;i++){
    if(!mask[i])continue;
    const queue=[i];
    mask[i]=0;
    for(let index=0;index<queue.length;index++){
      const pos=queue[index];
      for(const next of [pos-side,pos+side,pos-1,pos+1]){
        if(!mask[next] || Math.abs(next%side-pos%side)>1)continue;
        mask[next]=0;
        queue.push(next);
      }
    }
    largest=Math.max(largest,queue.length);
  }
  if(largest<mask.length*.002 || largest>mask.length*.2)return;
  document.querySelector('#diagnosis-summary').textContent='فيه تجمّع أصفر مائل للبرتقالي على سطح أخضر. السبب محتاج تأكيد.';
  document.querySelector('#diagnosis-followup').textContent='لو التجمّع شكله مسحوق على بثرات بارزة، الصدأ احتمال وارد. لو باين كحبيبات منفصلة ومنتظمة، ممكن يكون بيض حشرات. صوّر الورقة كاملة من الناحيتين، وخد لقطة واضحة للتجمّع من غير زووم رقمي. اكتب اسم المحصول لو تعرفه.';
}
function showUncertain(){
  document.querySelector('#diagnosis-summary').textContent='الصورة ما ادتش ترجيح كافي لتحديد المرض.';
  document.querySelector('#diagnosis-causes').replaceChildren();
  document.querySelector('#diagnosis-followup').textContent='جرّب صورة لورقة واحدة بإضاءة واضحة، أو اكتب اسم المحصول وأعد الفحص.';
  result.hidden=false;
}
function inferCrop(predictions,config,grain){
  const [first,second]=predictions;
  if(!first || first.score<0.85 || (second&&first.score-second.score<0.3)) return;
  const index=Number(config.label2id[first.label]);
  return cropGroups.find(crop=>Boolean(crop[4])===grain&&index>=crop[2]&&index<=crop[3]);
}
async function classifyLeaf(photo){
  const {classifier,RawImage}=await getEngine();
  const image=await prepare(photo,RawImage);
  return {predictions:await classifier(image,{top_k:arabic.length}), config:classifier.model.config};
}

const part=document.querySelector('#part');
part.addEventListener('change',()=>{
  result.hidden=true;
  status.textContent='';
  if(file.files[0]) form.requestSubmit();
});
const progress=document.querySelector('#scan-progress');
function trackDownload(event){
  if(event.status!=='progress'||!event.total||event.total<1000000)return;
  progress.max=event.total;
  progress.value=event.loaded;
  status.textContent='تحميل ملف الفحص على جهازك · '+Math.round(event.loaded/1048576)+' من '+Math.ceil(event.total/1048576)+' ميجابايت';
}
function setStage(message){
  progress.removeAttribute('value');
  status.textContent=message;
}
let rootEngine;
const swelling='plant roots with swollen knots or bead-like nodules';
const discoloration='dark decaying plant roots with damaged tissue';
const ordinary='plain thin plant roots without knots or decay';
const roots='exposed plant roots and fine root hairs';
const leaves='a close up of a plant leaf';
const grain='long narrow wheat or rice leaves';
const other='a non plant object or scene';
async function inspectImage(photo){
  if(!rootEngine){
    rootEngine=(async()=>{
      const {pipeline,RawImage,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      const classifier=await pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{device:'wasm',dtype:'q8',progress_callback:trackDownload});
      return {classifier,RawImage};
    })().catch(error=>{rootEngine=undefined;throw error;});
  }
  const {classifier,RawImage}=await rootEngine;
  const image=await prepare(photo,RawImage);
  if(part.value==='auto'){
    setStage('جاري التعرّف على الجزء المصوّر…');
    const [best,next]=await classifier(image,[roots,leaves,grain,other]);
    if(best.score<0.45 || best.score-next.score<0.08 || best.label===other){
      showUncertain();
      document.querySelector('#diagnosis-followup').textContent='مش واضح إذا كانت الصورة لورقة أو جذور. حدّد الجزء من الاختيارات اليدوية أو صوّر الجزء المصاب عن قرب.';
      return 'unknown';
    }
    if(best.label!==roots) return best.label===grain?'grain':'leaf';
  }
  setStage('جاري مقارنة شكل الجذور والعُقد…');
  const [first,second]=await classifier(image,[swelling,discoloration,ordinary]);
  document.querySelector('#leaf-note').hidden=true;
  let summary='الصورة مش كفاية لتحديد مشكلة في الجذور.';
  let followup='جرّب لقطة أقرب للجزء المتأثر بعد إزاحة التراب برفق. لو النبات بيذبل، اعرض عينة جذور على مهندس زراعي.';
  if(first.score>=0.65 && first.score-second.score>=0.20){
    if(first.label===swelling){
      summary='اشتباه في تعقّد الجذور أو وجود عُقد طبيعية.';
      followup='في البقوليات زي الفول والبرسيم، ممكن تكون عُقد طبيعية لتثبيت النيتروجين. ومن الاحتمالات كمان تعقّد الجذور بسبب النيماتودا. فحص عينة من الجذور والتربة يفرّق بينهم.';
    }else if(first.label===discoloration){
      summary='اشتباه في تعفّن الجذور بسبب مظهر الأجزاء الداكنة والتالفة.';
      followup='افحص ملمس الجزء الداكن. لو طري وبيتفكك بسهولة، ممكن يكون فيه تعفّن. تأكيد السبب محتاج فحص عينة.';
    }
  }
  document.querySelector('#diagnosis-summary').textContent=summary;
  document.querySelector('#diagnosis-causes').replaceChildren();
  document.querySelector('#diagnosis-followup').textContent=followup;
  result.hidden=false;
  return 'root';
}

const beanNames=['فاصوليا','فاصولية','فاصوليا خضراء','فاصوليا بيضاء','فاصوليا خضرا','فاصوليا جافة','common bean','bean','beans','green beans'];
const beanLabels=['اشتباه في صدأ الفاصوليا','اشتباه في التبقّع الزاوي لأوراق الفاصوليا','ورقة فاصوليا تبدو سليمة'];

const visiblePests={
  aphid:'قد تكون حشرات المنّ',
  mite:'اشتباه في أكاروسات العنكبوت الأحمر',
  ladybird:'الحشرة تشبه أبو العيد'
};
let pestModel;
async function screenPests(vector){
  if(!pestModel){
    const response=await fetch('/pest.json?v=1');
    if(!response.ok)throw Error('Pest model unavailable');
    pestModel=await response.json();
  }
  const norm=Math.hypot(...vector);
  if(!norm)return false;
  const scores=pestModel.weights.map((weights,id)=>({
    label:pestModel.labels[id],
    value:weights.reduce((sum,w,i)=>sum+w*vector[i]/norm,pestModel.bias[id])
  })).sort((a,b)=>b.value-a.value);
  const [first,second]=scores;
  const title=visiblePests[first.label];
  if(!title || first.value<=.42 || first.value-second.value<=.2)return false;
  document.querySelector('#diagnosis-summary').textContent=title;
  document.querySelector('#diagnosis-causes').replaceChildren();
  document.querySelector('#diagnosis-followup').textContent='تقدير بصري تجريبي. ظهور الحشرة في الصورة وحده ما يثبتش إنها سبب الضرر. صوّر الورقة كاملة من الناحيتين لفحص الأعراض.';
  document.querySelector('#leaf-note').hidden=true;
  status.textContent='اكتمل الفحص المبدئي للصورة.';
  result.hidden=false;
  return true;
}

let beanEngine;
async function beanScores(photo){
  if(!beanEngine) beanEngine=(async()=>{
    const ort=await import('https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.wasm.min.mjs');
    ort.env.wasm.numThreads=1;
    const session=await ort.InferenceSession.create('https://huggingface.co/onnxmodelzoo/mobilenetv2-12/resolve/23a2a25eaaa6fcd61865414c8a1acf13dda66b7a/mobilenetv2-12.onnx',{executionProviders:['wasm']});
    const response=await fetch('/bean.json?v=1');
    if(!response.ok) throw Error('Bean model unavailable');
    return {ort,session,model:await response.json()};
  })().catch(error=>{beanEngine=undefined;throw error});
  const {ort,session,model}=await beanEngine;
  const bitmap=await createImageBitmap(photo);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=224;
  const context=canvas.getContext('2d');
  const size=Math.min(bitmap.width,bitmap.height);
  try{
    if(size<80) throw Error('اختار صورة أوضح وأكبر للجزء المصوّر.');
    context.imageSmoothingQuality='high';
    context.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,224,224);
  }finally{bitmap.close()}
  const pixels=context.getImageData(0,0,224,224).data;
  const plane=224*224;
  const tensor=new Float32Array(plane*3);
  const mean=[.48145466,.4578275,.40821073];
  const deviation=[.26862954,.26130258,.27577711];
  for(let channel=0;channel<3;channel++){
    for(let i=0;i<plane;i++){
      tensor[plane*channel+i]=(pixels[i*4+channel]/255-mean[channel])/deviation[channel];
    }
  }
  const output=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',tensor,[1,3,224,224])});
  const vector=output[session.outputNames[0]].data;
  const norm=Math.hypot(...vector);
  const dot=(a,b)=>a.reduce((sum,value,index)=>sum+value*b[index],0);
  const similarity=dot(model.center,vector)/(norm*Math.hypot(...model.center));
  const centered=model.center.map((value,i)=>vector[i]/norm-value);
  const scores=model.weights.map((weights,id)=>({id,score:dot(weights,centered)})).sort((a,b)=>b.score-a.score);
  return {vector,similarity,limit:model.limit,top:scores[0].id,margin:scores[0].score-scores[1].score};
}
function displayBean(check){
  const accepted=check.similarity>=check.limit && check.margin>=.18;
  document.querySelector('#leaf-note').hidden=true;
  document.querySelector('#diagnosis-summary').textContent=accepted?beanLabels[check.top]:'الصورة مش كافية للتمييز بين حالات الفاصوليا المتاحة.';
  document.querySelector('#diagnosis-causes').replaceChildren();
  document.querySelector('#diagnosis-followup').textContent=accepted?'الفحص مبدئي وبيفترض إن الورقة فاصوليا. لو اسم المحصول مختلف، اكتبه وأعد الفحص.':'صوّر ورقة فاصوليا واحدة من قريب في ضوء النهار وخلي الجزء المصاب في المنتصف.';
  status.textContent='اكتمل فحص ورقة الفاصوليا.';
  result.hidden=false;
}

let scanning=false;
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(scanning)return;
  const photo=file.files[0];
  if(!photo||!['image/jpeg','image/png','image/webp'].includes(photo.type)||photo.size>12*1024*1024) {
    status.textContent='اختار صورة JPG أو PNG أو WebP بحجم أقل من ١٢ ميجابايت.';
    return;
  }
  const cropName=cropInput.value.trim();
  const crop=findCrop(cropName);
  const button=form.querySelector('button');
  scanning=true;
  progress.hidden=false;
  progress.removeAttribute('value');
  document.querySelector('#leaf-note').hidden=part.value==='root';
  part.disabled=true;button.disabled=true;file.disabled=true;cropInput.disabled=true;result.hidden=true;
  status.textContent='جاري تحليل الصورة. أول مرة ممكن تاخد وقت حسب الاتصال.';
  try {
    let automaticCheck;
    if(!cropName && part.value==='auto'){
      setStage('جاري فحص الصورة بحثًا عن آفات ظاهرة…');
      try{
        automaticCheck=await beanScores(photo);
        if(await screenPests(automaticCheck.vector))return;
      }catch(error){console.warn('Pest screening unavailable',error)}
      setStage('جاري التعرّف على الجزء المصوّر…');
    }
    const namedBean=beanNames.includes(normalizeCrop(cropName));
    if(namedBean && part.value==='leaf'){
      setStage('جاري فحص ورقة الفاصوليا…');
      displayBean(await beanScores(photo));
      return;
    }
    const route=part.value==='leaf'?'leaf':await inspectImage(photo);
    if(route==='root'||route==='unknown'){
      status.textContent=route==='root'?'اكتمل فحص الجذور المبدئي.':'تعذّر تحديد الجزء المصوّر.';
      return;
    }
    if(namedBean){
      setStage('جاري فحص ورقة الفاصوليا…');
      displayBean(await beanScores(photo));
      return;
    }
    if(!cropName && route==='leaf'){
      setStage('جاري التحقّق من نوع الورقة…');
      try{
        const check=automaticCheck ?? await beanScores(photo);
        if(check.similarity>=check.limit && check.margin>=.18){
          displayBean(check);
          return;
        }
      }catch(error){console.warn('Bean model unavailable',error)}
    }
    setStage('جاري فحص الورقة…');
    if(!crop && route==='grain'){
      const matches=await classifyGrain(photo);
      const detected=inferCrop(matches,{label2id:grainIds},true);
      if(detected){
        showPredictions(matches,{label2id:grainIds},detected,grainLabels);
        status.textContent='اكتمل فحص الورقة.';
        return;
      }
    }
    if(crop?.[4]==='grain'){
      showPredictions(await classifyGrain(photo),{label2id:grainIds},crop,grainLabels);
    } else {
      const {predictions,config}=await classifyLeaf(photo);
      const detected=crop||inferCrop(predictions,config,false);
      if(detected) showPredictions(predictions,config,detected);
      else {
        const grainConfig={label2id:grainIds};
        let grainPredictions=[];
        if(route!=='grain') grainPredictions=await classifyGrain(photo);
        const grainCrop=inferCrop(grainPredictions,grainConfig,true);
        if(grainCrop) showPredictions(grainPredictions,grainConfig,grainCrop,grainLabels);
        else {
          await describeLeaf(photo);
          status.textContent='اكتمل الفحص من غير تحديد مرض بعينه.';
          return;
        }
      }
    }
    if(cropName&&!crop) {
      const followup=document.querySelector('#diagnosis-followup');
      followup.textContent='اسم المحصول المكتوب ('+cropName+') غير مدعوم، فالفحص اعتمد على شكل الورقة فقط. '+followup.textContent;
    }
    status.textContent='نتيجة الفحص جاهزة.';
  } catch(e) {console.error(e);
    status.textContent=e?.message==='اختار صورة أوضح وأكبر للجزء المصوّر.'?e.message:'الفحص ما اكتملش. اتأكد من الإنترنت ومساحة الجهاز واضغط إعادة الفحص. تقدر تختار ورقة النبات يدويًا لتخطي نموذج التعرّف التلقائي.';
  } finally {
    progress.hidden=true;
    scanning=false;part.disabled=false;button.disabled=false;file.disabled=false;cropInput.disabled=false;
  }
});
