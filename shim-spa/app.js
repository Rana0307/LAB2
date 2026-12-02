import {loadCatalog, localized, filterFoods, sampleImages, nextIndex} from './nutrition.mjs';

const strings = {
  mn: {title:'Хүнсний найрлага', intro:'Монгол хүнсний дээжийн найрлага, эрдэс бодис, аминдэмийг харьцуулаарай.', sub:'Хүнсний мэдээллийн сан', foods:'Дээж', groups:'Бүлэг', photos:'Зураг', search:'Нэрээр хайх', hint:'Жишээ нь арвай', go:'Хайх', group:'Хүнсний бүлэг', all:'Бүх бүлэг', samples:'Дээжийн код сонгох', settings:'Харуулах мэдээлэл', results:'Хайлтын үр дүн', more:'Дараагийн дээжүүд', empty:'Тохирох дээж олдсонгүй.', loading:'Өгөгдлийг ачаалж байна…', failed:'Өгөгдөл ачаалж чадсангүй.', account:'Windows бүртгэл', metric:'Үзүүлэлт', types:['Үндсэн найрлага','Эрдэс бодис','Аминдэм','Цуглуулсан мэдээлэл','Идэх ба хаях хэсэг','Боловсруулалт','Тайлбар','Дээжийн зураг']},
  en: {title:'Food composition', intro:'Compare nutrients, minerals and vitamins in Mongolian food samples.', sub:'Food composition database', foods:'Samples', groups:'Groups', photos:'Photos', search:'Search by name', hint:'For example barley', go:'Search', group:'Food group', all:'All groups', samples:'Select food codes', settings:'Show information', results:'Search results', more:'More samples', empty:'No matching samples.', loading:'Loading catalog…', failed:'Could not load the catalog.', account:'Windows account', metric:'Measure', types:['Proximates','Minerals','Vitamins','Collection information','Edible and inedible parts','Preparation','Description','Sample photos']}
};
const mnFields = {'Energy (kcal)':'Илчлэг (ккал)','Water (g)':'Ус (г)','Protein (g)':'Уураг (г)','Fat (g)':'Өөх тос (г)','Ash (g)':'Үнс (г)','Carbohydrate (g)':'Нүүрс ус (г)','Calcium (mg)':'Кальци (мг)','Iron (mg)':'Төмөр (мг)','Phosphorus (mg)':'Фосфор (мг)','Potassium (mg)':'Кали (мг)','Sodium (mg)':'Натри (мг)','Vitamin A (μg)':'А аминдэм (мкг)','Vitamin C (mg)':'С аминдэм (мг)','Thiamin (mg)':'Тиамин (мг)','Riboflavin (mg)':'Рибофлавин (мг)','Refuse (%)':'Хаягдал (%)','Collection area':'Цуглуулсан газар','Collection date':'Цуглуулсан огноо','Basis of sample selection':'Дээж сонгосон үндэслэл','Additional collection information':'Нэмэлт мэдээлэл','Inedible part (discarded part)':'Идэхгүй хэсэг','Weight of whole part (g/1 piece)':'Нийт жин (г/ш)','Weight of inedible part (g/1 piece)':'Хаягдлын жин (г/ш)','Weight of edible part (g/1 piece)':'Идэх хэсгийн жин (г/ш)','Cooking (processing) method':'Боловсруулах арга','Other cooking (processing) conditions':'Боловсруулах бусад нөхцөл','Reference for condition setting':'Нөхцөлийн эх сурвалж','Description':'Тайлбар'};
const types = ['proximates','minerals','vitamins','collection_information','edible_inedible_part','pretreatment_conditions','description','images'];
const state = {lang:localStorage.getItem('shim-language')==='en'?'en':'mn', group:'', query:'', codes:new Set(), types:new Set(types.slice(0,3)), limit:4};
const $ = id => document.getElementById(id);
const make = (tag, value) => { const node = document.createElement(tag); if(value !== undefined) node.textContent=value; return node; };
let catalog;
let account = '';
let gallery = {paths:[],index:0};
const dialog = document.querySelector('dialog');
const t = key => strings[state.lang][key];
const value = item => localized(item,state.lang);

function updateClock() {
  const now=new Date();
  $('clock').dateTime=now.toISOString();
  $('clock').textContent=new Intl.DateTimeFormat(state.lang==='mn'?'mn-MN':'en-GB',{dateStyle:'medium',timeStyle:'medium'}).format(now);
  $('photo-meta').textContent = [account, $('clock').textContent].filter(Boolean).join(' · ');
}
function checkbox(parent,label,checked,action) {
  const row=make('label');
  const input=make('input');
  input.type='checkbox'; input.checked=checked;
  input.addEventListener('change',()=>action(input.checked));
  row.append(input,document.createTextNode(label)); parent.append(row);
}
function renderLocales() {
  document.documentElement.lang=state.lang;
  $('language').textContent=state.lang==='mn'?'EN':'МН';
  $('machine').textContent=account ? `${t('account')} · ${account}` : '';
  for(const [id,key] of Object.entries({subtitle:'sub',title:'title',intro:'intro','search-label':'search',submit:'go','group-label':'group','samples-label':'samples','settings-label':'settings','results-title':'results',more:'more'})) $(id).textContent=t(key);
  $('query').placeholder=t('hint'); updateClock();
}
function renderControls() {
  const groups=new Map(catalog.foods.map(food=>[food.food_group.en,food.food_group]));
  $('stats').replaceChildren(...[[catalog.foods.length,'foods'],[groups.size,'groups'],[Object.values(catalog.images).flat().length,'photos']].map(([count,label])=>{
    const el=make('div'); el.append(make('b',count),document.createTextNode(t(label))); return el;
  }));
  $('group').replaceChildren(new Option(t('all'),''));
  for(const [key,group] of [...groups].sort((a,b)=>value(a[1]).localeCompare(value(b[1]),state.lang))) $('group').add(new Option(value(group),key));
  $('group').value=state.group;
  $('samples').replaceChildren();
  for(const food of catalog.foods.filter(food=>!state.group||food.food_group.en===state.group)){
    checkbox($('samples'),`${food.food_code} · ${value(food.food_name)}`,state.codes.has(food.food_code),checked=>{
      checked?state.codes.add(food.food_code):state.codes.delete(food.food_code);
      state.limit=4; renderResults();
    });
  }
  $('settings').replaceChildren();
  types.forEach((type,index)=>checkbox($('settings'),t('types')[index],state.types.has(type),checked=>{
    checked?state.types.add(type):state.types.delete(type);
    renderResults();
  }));
}
function renderResults() {
  const matched=filterFoods(catalog.foods,state);
  const visible=matched.slice(0,state.limit);
  $('status').textContent=`${visible.length} / ${matched.length}`;
  $('more').hidden=visible.length===matched.length;
  const root=$('results');
  root.replaceChildren();
  if(!visible.length){root.append(make('p',t('empty')));return;}
  const cards=make('div'); cards.className='cards'; root.append(cards);
  for(const food of visible){
    const card=make('article'); card.className='card';
    const paths=sampleImages(catalog.images,food.food_code);
    if(paths.length && state.types.has('images')){
      const preview=make('button');
      const image=make('img'); image.src=paths[0]; image.alt=value(food.food_name); image.loading='lazy';
      preview.append(image,document.createTextNode(`${t('photos')} · ${paths.length}`));
      preview.addEventListener('click',()=>openGallery(food,paths)); card.append(preview);
    }
    card.append(make('small',food.food_code),make('h3',value(food.food_name)),make('small',value(food.province))); cards.append(card);
  }
  for(const type of types.filter(type=>type!=='images'&&state.types.has(type))) root.append(nutrientTable(type,visible));
}
function nutrientTable(type,foods) {
  const cells = foods.map(food => {
    const item=food[type];
    if(item==null) return {};
    if(type==='description') return {Description:item};
    return item;
  });
  const keys=[...new Set(cells.flatMap(Object.keys))];
  const section=make('section'); section.className='table-box'; section.append(make('h3',t('types')[types.indexOf(type)]));
  const table=make('table'); const head=table.createTHead().insertRow();
  for(const title of [t('metric'),...foods.map(food=>value(food.food_name))]){const th=make('th',title);th.scope='col';head.append(th);}
  const body=table.createTBody();
  for(const key of keys){const row=body.insertRow();const th=make('th',state.lang==='mn'?(mnFields[key]??key):key);th.scope='row';row.append(th);for(const cell of cells) row.insertCell().textContent=value(cell[key]);}
  if(!keys.length){const td=body.insertRow().insertCell();td.colSpan=foods.length+1;td.textContent='—';}
  section.append(table); return section;
}
function openGallery(food, paths) {
  gallery={paths,index:0};
  $('photo-title').textContent=`${value(food.food_name)} · ${food.food_code}`;
  refreshGallery(); dialog.showModal();
}
function refreshGallery() {
  $('photo').src=gallery.paths[gallery.index]; $('photo').alt=$('photo-title').textContent;
  $('position').textContent=`${gallery.index+1} / ${gallery.paths.length}`;
  $('previous').disabled=$('next').disabled=gallery.paths.length<2;
}
function move(step){gallery.index=nextIndex(gallery.index,step,gallery.paths.length);refreshGallery();}
$('previous').onclick=()=>move(-1);
$('next').onclick=()=>move(1);
$('close').onclick=()=>dialog.close();
dialog.onkeydown=event=>{if(event.key==='ArrowLeft')move(-1);if(event.key==='ArrowRight')move(1);};
$('language').onclick=()=>{
  state.lang=state.lang==='en'?'mn':'en';
  localStorage.setItem('shim-language',state.lang);
  renderLocales(); if(catalog){renderControls();renderResults();}
};
$('search').onsubmit=event=>{event.preventDefault();state.query=$('query').value;state.limit=4;if(catalog)renderResults();};
$('group').onchange=()=>{state.group=$('group').value;state.codes.clear();state.limit=4;if(catalog){renderControls();renderResults();}};
$('more').onclick=()=>{state.limit+=4;renderResults();};
renderLocales();setInterval(updateClock,1000);$('status').textContent=t('loading');
fetch('./session.json',{cache:'no-store'}).then(result=>result.ok?result.json():{}).then(session=>{account=session.account??'';renderLocales();}).catch(()=>{});
try {catalog=await loadCatalog();renderControls();renderResults();}
catch(error){$('status').textContent=t('failed');console.error(error);}



