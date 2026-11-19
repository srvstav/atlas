'use strict';
const $ = id => document.getElementById(id);
const coverData = /*COVERS*/[];
let places, active, current = [], viewToken = 0;
function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
function metadata() {
  if (!places) places = fetch('places.json').then(r => {if (!r.ok) throw Error(); return r.json()}).then(rows => new Map(rows.map(r => [r.id, r]))).catch(e => {places = null; throw e});
  return places;
}
const collection = shuffle(coverData);
for (const group of [...new Set(collection.map(c => c[2]))].sort()) $('region').add(new Option(group, group));
function loadCover(img, cover, priority) {
  img.dataset.loaded = '1';
  img.fetchPriority = priority;
  let fallback = 0;
  img.onerror = async () => {
    img.removeAttribute("srcset");
    const row = (await metadata()).get(cover[0]);
    if (fallback < row.photos.length) img.src = row.photos[fallback++].img;
    else { img.onerror = null; img.alt = cover[1] + ' — photograph unavailable' }
  };
  if(cover[3].startsWith("photos/")){img.sizes="(min-width:1150px) 16vw, (min-width:720px) 25vw, (max-width:599px) 32vw, 33vw";img.srcset=(cover[3].startsWith("photos/") && typeof compactCovers!=="undefined" ? cover[3].replace("-320.webp","-208.webp")+" 208w, " : "")+cover[3]+" 320w, "+cover[3].replace("-320.webp","-640.webp")+" 640w";}
  if(typeof compactCovers!=="undefined" && cover[3].startsWith("photos/") && matchMedia("(max-width:540px)").matches){
    img.removeAttribute("srcset"); img.src=cover[3].replace("-320.webp","-208.webp"); return;
  }
  img.src = cover[3].startsWith('/thumb/') && img.clientWidth * devicePixelRatio <= 320 ? cover[3]+'?size=small' : cover[3];
}
const ahead = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) {const img=e.target; ahead.unobserve(img); if(!img.dataset.loaded)loadCover(img,collection[+img.dataset.index],'auto')}
},{rootMargin:navigator.connection?.saveData?'40px':'220px'});
function draw(){
  current = collection.filter(c=>!$('region').value || c[2] === $('region').value);
  ahead.disconnect(); $('wall').replaceChildren(); cursor=0; appendBatch();
}
let cursor=0;
const more=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))appendBatch()},{rootMargin:'500px'});
function appendBatch(){
  more.disconnect();
  const fragment=document.createDocumentFragment();
  for(const c of current.slice(cursor,cursor+24)){
    const f=document.createElement('figure'),b=document.createElement('button'),im=new Image(),cap=document.createElement('figcaption');
    b.className='tile';b.setAttribute('aria-label','View '+c[1]);im.alt=c[1];im.decoding='async';im.dataset.index=collection.indexOf(c);
    b.append(im);cap.textContent=c[1];f.append(b,cap);fragment.append(f);
    b.onclick=()=>openPlace(c,0);if(cursor++<3)loadCover(im,c,'high');else ahead.observe(im);
  }
  $('wall').append(fragment);
  if(cursor<current.length)more.observe($('wall').lastElementChild);
}
draw();$('region').onchange=draw;
async function openPlace(cover,j){
  const token=++viewToken;active=cover;$('name').textContent=cover[1];
  if(!$('viewer').open)$('viewer').showModal();
  const row=(await metadata()).get(cover[0]);if(token!==viewToken)return;
  const photo=row.photos[j],im=$('full');im.alt=photo.title;im.referrerPolicy='no-referrer';im.onerror=()=>{im.onerror=null;im.src=cover[3]};im.src=photo.img;
  $('note').textContent=row.note;$('views').replaceChildren();
  if(row.photos.length>1)row.photos.forEach((p,k)=>{const b=document.createElement('button');b.textContent='View '+(k+1);b.setAttribute('aria-pressed',String(k===j));b.onclick=()=>openPlace(cover,k);$('views').append(b)});
}
function step(n){const i=current.indexOf(active);openPlace(current[(i+n+current.length)%current.length],0)}
$('close').onclick=()=>$('viewer').close();$('next').onclick=()=>step(1);$('prev').onclick=()=>step(-1);
$('viewer').onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}};
let touch; $('full').ontouchstart=e=>{touch=e.touches.length===1?e.touches[0]:null};$('full').ontouchend=e=>{if(!touch)return;const x=e.changedTouches[0].clientX-touch.clientX,y=e.changedTouches[0].clientY-touch.clientY;touch=null;if(Math.abs(x)>65&&Math.abs(x)>2*Math.abs(y))step(x<0?1:-1)};
$('jump').onclick=()=>$('ledger').open=true;
$('ledger').ontoggle=async()=>{if(!$('ledger').open||$('sources').children.length)return;const rows=await metadata();const fragment=document.createDocumentFragment();for(const r of rows.values()){const p=document.createElement('p');p.append(r.name);for(const photo of r.photos){const a=document.createElement('a');a.href=photo.page;a.target='_blank';a.rel='noreferrer';a.textContent=photo.title+' · '+photo.credit;p.append(a)}fragment.append(p)}$('sources').replaceChildren(fragment)};
