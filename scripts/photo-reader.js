'use strict';
// Public reading only. Publishing continues through the existing authenticated admin.
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText=d=>d.slice(0,10).replaceAll('-','.');
let entries=[],homeEntries=[],page=0,pageSize=10,viewMode='grid',selected=-1;
try{if(localStorage.getItem('wrg-photo-view')==='list')viewMode='list'}catch{}
function image(r,eager=false){return `<button class="image-button" data-photo="${esc(r.id)}" aria-label="放大查看：${esc(r.caption)}"><img src="${esc(r.image)}" alt="${esc(r.caption)}" loading="${eager?'eager':'lazy'}" decoding="async"></button>`}
function meta(r){return `<div class="photo-meta"><time datetime="${esc(r.date)}">${dateText(r.date)}</time>${r.sample?'<span>示例</span>':''}</div>`}
function chooseHome(){
 const latest=entries.slice(0,2),older=entries.slice(2),previous=homeEntries.map(r=>r.id).join();
 for(let i=older.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[older[i],older[j]]=[older[j],older[i]]}
 homeEntries=[...latest,...older.slice(0,4)];
 if(older.length>1&&homeEntries.map(r=>r.id).join()===previous)homeEntries=[...latest,...older.slice(1),older[0]].slice(0,6);
}
function updateCoverControls(){
 const cover=$('category-entries'),end=cover.scrollWidth-cover.clientWidth;
 $('cover-previous').disabled=end<2||cover.scrollLeft<2;$('cover-next').disabled=end<2||cover.scrollLeft>=end-2;
}
function scrollCover(direction){
 const cover=$('category-entries'),reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 cover.scrollBy({left:direction*cover.clientWidth*.9,behavior:reduced?'auto':'smooth'});
}
function renderHome(){
 $('shuffle-photos').disabled=entries.length<4;
 $('category-entries').classList.toggle('album-wall-empty',!homeEntries.length);
 if(!homeEntries.length){$('category-entries').innerHTML='<p class="empty">这里还没有照片。</p>';requestAnimationFrame(updateCoverControls);return}
 const slots=[0,1,2,3,4,5];
 $('category-entries').innerHTML=[0,1,2].map(col=>`<div class="album-preview-column">${slots.slice(col*2,col*2+2).map(i=>{const r=homeEntries[i];return r?`<article class="photo-entry">${image(r,true)}<div class="preview-caption"><p title="${esc(r.caption)}">${esc(r.caption)}</p>${meta(r)}</div></article>`:''}).join('')}</div>`).join('');
 $('category-entries').scrollLeft=0;requestAnimationFrame(updateCoverControls);
}
function renderDiary(){
 const pages=Math.max(1,Math.ceil(entries.length/pageSize));page=Math.max(0,Math.min(page,pages-1));
 const visible=entries.slice(page*pageSize,(page+1)*pageSize),months=[...new Set(visible.map(r=>r.date.slice(0,7)))];
 $('diary-entries').className=viewMode==='grid'?'album-months':'diary-list album-months';
 $('diary-entries').innerHTML=months.map(month=>{const [year,n]=month.split('-'),items=visible.filter(r=>r.date.startsWith(month));return `<section class="album-month"><h2>${esc(year)} 年 ${Number(n)} 月</h2><div class="${viewMode==='grid'?'album-grid':'album-list'}">${items.map(r=>viewMode==='grid'?`<article class="album-cell">${image(r)}${r.sample?'<span class="album-sample">示例</span>':''}</article>`:`<article class="diary-entry">${image(r)}<div class="diary-copy"><p>${esc(r.caption)}</p>${meta(r)}</div></article>`).join('')}</div></section>`}).join('')||'<p class="empty">这里还没有照片。</p>';
 $('photo-grid-view').setAttribute('aria-pressed',String(viewMode==='grid'));$('photo-list-view').setAttribute('aria-pressed',String(viewMode==='list'));
 $('diary-pages').innerHTML=`<label>每页 <select aria-label="每页照片条数">${[5,10,20,30,50,100,200].map(n=>`<option ${n===pageSize?'selected':''}>${n}</option>`).join('')}</select> 条</label><button class="text-button" data-page="-1" ${page===0?'disabled':''}>上一页</button><span>${page+1} / ${pages}</span><button class="text-button" data-page="1" ${page===pages-1?'disabled':''}>下一页</button>`;
 $('diary-pages').querySelector('select').onchange=e=>{pageSize=Number(e.target.value);page=0;renderDiary()};
 $('diary-pages').querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{page+=Number(b.dataset.page);renderDiary();$('diary-entries').scrollIntoView({block:'start'})});
}
function setView(mode){viewMode=mode;try{localStorage.setItem('wrg-photo-view',mode)}catch{}renderDiary()}
function showPhoto(index){
 if(index<0||index>=entries.length)return;selected=index;const r=entries[index];
 $('full-photo').src=r.image;$('full-photo').alt=r.caption;$('full-caption').textContent=r.caption;$('full-date').textContent=dateText(r.date);$('full-date').dateTime=r.date;
 $('photo-position').textContent=(index+1)+' / '+entries.length;$('previous-photo').disabled=index===0;$('next-photo').disabled=index===entries.length-1;
 if(!$('photo-dialog').open)$('photo-dialog').showModal();
}
function route(){
 const view=(location.hash||'#yangquan').slice(1);
 if(view==='home'){location.assign('../index.html');return}
 if(!['yangquan','diary'].includes(view)){location.assign('../admin/#/collections/photos');return}
 document.body.dataset.photoView=view;document.querySelectorAll('main>section').forEach(n=>n.hidden=n.id!==view+'-view');document.querySelector('.demo-bar').hidden=true;
 document.title=(view==='diary'?'全部记录':'照片日记')+' · 漾泉 · 闻日光';window.scrollTo(0,0);requestAnimationFrame(updateCoverControls);
}
document.querySelectorAll('.write-link').forEach(b=>b.onclick=()=>location.assign('../admin/#/collections/photos'));
document.body.addEventListener('click',e=>{const b=e.target.closest('[data-photo]');if(b)showPhoto(entries.findIndex(r=>r.id===b.dataset.photo))});
$('shuffle-photos').onclick=()=>{chooseHome();renderHome();$('album-status').textContent='已换一组，最新两张保留。'};
$('cover-previous').onclick=()=>scrollCover(-1);$('cover-next').onclick=()=>scrollCover(1);$('category-entries').addEventListener('scroll',updateCoverControls,{passive:true});window.addEventListener('resize',updateCoverControls);
$('photo-grid-view').onclick=()=>setView('grid');$('photo-list-view').onclick=()=>setView('list');
$('close-photo').onclick=()=>$('photo-dialog').close();$('photo-dialog').onclick=e=>{if(e.target===$('photo-dialog'))$('photo-dialog').close()};
$('previous-photo').onclick=()=>showPhoto(selected-1);$('next-photo').onclick=()=>showPhoto(selected+1);
document.addEventListener('keydown',e=>{if(!$('photo-dialog').open)return;if(e.key==='ArrowLeft'){e.preventDefault();showPhoto(selected-1)}if(e.key==='ArrowRight'){e.preventDefault();showPhoto(selected+1)}});
$('credits').onclick=()=>$('credits-dialog').showModal();$('close-credits').onclick=()=>$('credits-dialog').close();
window.addEventListener('hashchange',route);route();
fetch('entries.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{
 entries=data.entries.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 document.querySelectorAll('.entry-count').forEach(n=>n.textContent=entries.length+' 张照片');chooseHome();renderHome();renderDiary();
 if(data.articles?.length){const section=document.createElement('section');section.className='yangquan-articles';section.innerHTML='<h2>写在漾泉</h2>'+data.articles.map(a=>`<p><time>${dateText(a.date)}</time>　<a href="../${esc(a.url)}">${esc(a.title)}</a></p>`).join('');$('yangquan-view').append(section)}
}).catch(()=>{for(const id of ['category-entries','diary-entries'])$(id).innerHTML='<p class="empty" role="status">照片暂时未能加载，请刷新重试。</p>';$('category-entries').classList.add('album-wall-empty');$('shuffle-photos').disabled=true});
