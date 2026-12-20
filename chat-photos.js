// Use a native snap scroller so iOS follows the finger during a swipe.
window.showChatPhotos=function(dialog,items,start){
 if(start<0||dialog.open)return;
 const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
 host.style.cssText='width:100%;height:100%;min-height:0';
 dialog.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:none;border-radius:0;background:rgba(0,0,0,.81);overflow:hidden;overscroll-behavior:none';
 root.innerHTML=`<style>
 :host{color:white;font:16px/1.4 system-ui,sans-serif}
 section{height:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;box-sizing:border-box;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
 header{text-align:center;padding:14px 52px;overflow-wrap:anywhere}
 small{color:#ccc;display:block;margin-top:3px;font-size:12px}
 button,a{font:24px system-ui;color:white;background:none;border:0;text-decoration:none;cursor:pointer;display:grid;place-items:center;min-width:46px;height:46px}
 .close{position:absolute;right:6px;top:calc(6px + env(safe-area-inset-top));font-size:30px}
 main{display:flex;overflow-x:auto;overflow-y:hidden;overscroll-behavior:contain;scroll-snap-type:x mandatory;scrollbar-width:none}
 main::-webkit-scrollbar{display:none}
 figure{flex:0 0 100%;height:100%;margin:0;display:grid;place-items:center;scroll-snap-align:start;scroll-snap-stop:always}
 img{width:93%;height:100%;min-height:0;object-fit:contain;user-select:none}
 footer{display:flex;justify-content:space-between;align-items:center;padding:10px 12px}
 button:disabled,a:not([href]){opacity:.28;pointer-events:none}
 </style><section><header><strong></strong><small></small><button class="close" aria-label="ปิด">×</button></header>
 <main></main><footer><button class="info" aria-label="ข้อมูลภาพ">ⓘ</button><button class="prev" aria-label="ก่อนหน้า">‹</button><span aria-live="polite"></span><button class="next" aria-label="ถัดไป">›</button><button class="save" type="button" disabled aria-label="ดาวน์โหลด"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v15m-7-7 7 7 7-7M3 21h18"/></svg></button></footer></section>`;
 const find=q=>root.querySelector(q),rail=find('main'),save=find('.save'),urls=[];
 let current=-1,closed=false;
 const slides=items.map(()=>rail.appendChild(document.createElement('figure')));
 async function load(i){
  const slide=slides[i];
  if(!slide||slide.childNodes.length)return;
  slide.textContent='กำลังโหลด…';
  try{
   const source=await items[i].src();
   if(closed)return;
   const img=new Image();
   img.alt=items[i].name;img.draggable=false;img.style.webkitTouchCallout='none';
   img.onerror=()=>{slide.textContent='เปิดรูปไม่ได้'};
   if(typeof source==='string')img.src=source;
   else{img.src=URL.createObjectURL(source);urls.push(img.src)}
   slide.replaceChildren(img);
   if(i===current)save.disabled=false;
  }catch{slide.textContent='โหลดรูปไม่ได้ หรือไฟล์หมดอายุแล้ว'}
 }
 function show(i){
  if(i===current||!items[i])return;
  current=i;
  const item=items[i];
  find('strong').textContent=item.from;
  find('small').textContent=new Date(item.time).toLocaleString('th-TH-u-ca-gregory');
  find('span').textContent=(i+1)+' / '+items.length;
  find('.prev').disabled=i===0;find('.next').disabled=i===items.length-1;
  save.disabled=true;
  const img=slides[i].querySelector('img');if(img)save.disabled=false;
  load(i);load(i-1);load(i+1);
 }
 save.onclick=e=>{
  e.preventDefault();e.stopPropagation();
  const img=slides[current].querySelector('img');
  if(!img?.src)return;
  const a=document.createElement('a');a.href=img.src;a.download=items[current].name;
  document.body.append(a);a.click();a.remove();
 };
 function step(n){rail.scrollTo({left:(current+n)*rail.clientWidth,behavior:'smooth'})}
 rail.onscroll=()=>show(Math.round(rail.scrollLeft/rail.clientWidth));
 find('.prev').onclick=()=>step(-1);find('.next').onclick=()=>step(1);
 find('.info').onclick=()=>{const img=slides[current].querySelector('img');alert(items[current].name+(img?' · '+img.naturalWidth+' × '+img.naturalHeight+' px':''))};
 find('.close').onclick=()=>dialog.close();
 dialog.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}};
 dialog.onclose=()=>{closed=true;urls.forEach(url=>URL.revokeObjectURL(url));dialog.replaceChildren();dialog.onkeydown=dialog.onclose=null};
 dialog.replaceChildren(host);dialog.showModal();rail.scrollLeft=start*rail.clientWidth;show(start);
};
