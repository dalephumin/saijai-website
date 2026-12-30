// The active face uses the existing layer controls. Snapshot metadata only;
// the immutable decoded photos and background-removal canvases are shared.
function blankFace(){
 return {stack:[],layers:[],images:[],captions:['above','below'].map((id,i)=>({
  id,text:'',x:450,y:i?718:230,font:'Noto Sans Thai',size:58,gap:0,arc:false,bend:i?-55:55
 }))}
}
let side=0,faces=[blankFace(),blankFace()],typeIndex=0
const sideNames=['ด้านหน้า','ด้านหลัง']
function storeFace(){
 faces[side]={stack,current,layers,images,captions}
 return faces
}
function activeFaces(){return storeFace().slice(0,p===1?2:1)}
function orderPhotos(){return activeFaces().flatMap(face=>face.images)}
function loadFace(index){
 side=index
 ;({stack,current,layers,images,captions}=faces[index])
 captions.forEach((t,i)=>{
  $(t.id).value=$('design').elements[i?'bottom':'top'].value=t.text
  syncLock(t)
 })
 syncType();syncTools();showImages();displayModel()
}
function cloneFace(face){
 const copy=face.stack.map(layer=>({...layer,colored:null}))
 const lookup=l=>copy[face.stack.indexOf(l)]
 return {stack:copy,current:lookup(face.current),layers:face.layers.map(lookup),
  images:face.images.slice(),captions:face.captions.map(t=>({...t}))}
}
const past=[],future=[],photoURLs=new Set()
let lastEdit='',lastTime=0
function snapshot(){return {side,c,faces:storeFace().map(cloneFace)}}
function updateHistory(){
 $('undo').disabled=!past.length||processing
 $('redo').disabled=!future.length||processing
 // Limit retained deleted photos too, since a single 25 MP decode can be large.
 const used=new Set()
 for(const state of [...past,...future,{faces:storeFace()}]){
  for(const face of state.faces)for(const l of face.layers)used.add(l.img.src)
 }
 for(const src of photoURLs)if(!used.has(src)){URL.revokeObjectURL(src);photoURLs.delete(src)}
}
function beforeEdit(key=''){
 const now=performance.now()
 if(!key||key!==lastEdit||now-lastTime>600){
  past.push(snapshot())
  const retained=new Set()
  for(let i=past.length-1;i>=0;i--){
   for(const f of past[i].faces)for(const l of f.layers)retained.add(l.img)
   if(past.length-i>32||retained.size>10){past.splice(0,i+1);break}
  }
  future.length=0
  updateHistory()
 }
 lastTime=now;lastEdit=key
}
function travel(from,to){
 if(processing||drag||!from.length||document.querySelector('dialog[open]'))return
 lastEdit=''
 to.push(snapshot())
 const state=from.pop()
 faces=state.faces;c=state.c
 loadFace(p===1?state.side:0);choose(c);updateHistory()
}
$('undo').onclick=()=>travel(past,future)
$('redo').onclick=()=>travel(future,past)
document.addEventListener('keydown',e=>{
 if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='z'||e.isComposing||document.querySelector('dialog[open]'))return
 if(e.target.matches('input:not(#above,#below),textarea,[contenteditable]'))return
 e.preventDefault()
 if(e.shiftKey)travel(future,past)
 else travel(past,future)
})
function ask(title,text,accept){
 const dialog=$('studioDialog')
 $('question').textContent=title;$('explain').textContent=text
 dialog.returnValue=''
 dialog.onclose=()=>{if(dialog.returnValue==='ok')accept()}
 dialog.showModal()
}
function clearStudio(){
 faces=[blankFace(),blankFace()]
 lastEdit='';loadFace(0);updateHistory()
}
$('resetArt').onclick=()=>{
 if(processing)return statusText('รอประมวลผลรูปก่อนรีเซ็ต')
 ask('รีเซ็ตแบบทั้งหมด?','ล้างรูป ลาย และข้อความทั้งสองด้าน โดยเก็บรายการไซส์และจำนวนในตะกร้าไว้',()=>{
  beforeEdit();c=0;clearStudio();choose(0)
 })
}
function switchSide(index){
 if(index===side||processing||p===4||!catalog)return
 function switchNow(){
  beforeEdit();loadFace(index)
 }
 if(index&&p!==1){
  const price=catalog[1].sizes
  ask('เปลี่ยนเป็น Bootleg Duo?','สกรีนหน้า + หลัง '+money(price[0].price)+'–'+money(price.at(-1).price)
   +(items.length?' การเปลี่ยนแพ็กเกจจะล้างตะกร้าเดิม':''),()=>{
    $('pack').selectedIndex=1;changePackage(1);switchNow()
   })
 }else switchNow()
}
for(const b of document.querySelectorAll('[data-side]'))b.onclick=()=>switchSide(+b.dataset.side)
let rearRequest=0
function syncSide(){
 const request=++rearRequest
 const rear=$('rearModel')
 document.querySelectorAll('[data-side]').forEach((b,i)=>{
  b.disabled=!!i&&p===4||processing
  b.setAttribute('aria-pressed',String(i===side))
 })
 $('sideNote').textContent=p===4?'เสื้อเด็กสกรีนด้านหน้าเท่านั้น':p===1?'Bootleg Duo · แยกแบบด้านหน้าและด้านหลัง':'ด้านหลังสำหรับแพ็กเกจสกรีนหน้า + หลัง'
 $('editFace').hidden=p!==1
 $('editFace').textContent='กำลังแก้ไข'+sideNames[side]+' · แนบรูปทั้งสองด้านรวม 3–5 ภาพ'
 frame.classList.toggle('rear',!!side)
 $('hero').hidden=!!side
 rear.hidden=!side
 if(!side)return
 frame.style.setProperty('--rear-y',backModels[model].y/512*100+'%')
 const ctx=rear.getContext('2d')
 ctx.clearRect(0,0,512,1024)
 backFrame(c,model).then(image=>{
  if(request===rearRequest)ctx.drawImage(image,0,0,512,1024)
 }).catch(()=>{if(request===rearRequest)statusText('โหลดภาพด้านหลังไม่ได้ กรุณาลองใหม่')})
}
const typeTabs=document.querySelectorAll('.typeTabs button')
const typeProps={typeFont:'font',typeColor:'ink',typeSize:'size',typeGap:'gap',typeArc:'arc',typeBend:'bend'}
function ink(t,color){return t.ink||(color?'#000000':'#ffffff')}
function syncType(){
 const t=captions[typeIndex]
 typeTabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(typeIndex===i)))
 $('typeFields').disabled=!!t.locked
 for(const [id,key] of Object.entries(typeProps)){
  if(key==='arc')$(id).checked=t.arc
  else $(id).value=key==='ink'?ink(t,c):t[key]
 }
 $('typeBend').disabled=!t.arc
 $('degrees').textContent=t.bend+'°'
}
function changeType(key,value){
 const t=captions[typeIndex]
 if(t.locked)return
 beforeEdit(t.id+key);t[key]=value
 syncType();paint()
 if(key==='font')document.fonts.load(fontSpec(t)).then(()=>paint()).catch(()=>statusText('โหลดฟอนต์ไม่ได้ ใช้ฟอนต์สำรอง'))
}
typeTabs.forEach((b,i)=>{
 b.onclick=$(i?'below':'above').onfocus=()=>{typeIndex=i;syncType()}
})
for(const [id,key] of Object.entries(typeProps)){
 const el=$(id)
 el.oninput=()=>changeType(key,el.type==='range'?+el.value:key==='arc'?el.checked:el.value)
}
for(const b of document.querySelectorAll('[data-ink]')){
 b.style.background=b.dataset.ink
 b.onclick=()=>changeType('ink',b.dataset.ink)
}
$('autoInk').onclick=()=>changeType('ink',null)
$('guides').onchange=()=>paint()
function fontSpec(t){
 return (t.font==='Anton'?'400 ':'700 ')+t.size+'px "'+t.font+'","Noto Sans Thai",Arial,sans-serif'
}
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter('th',{granularity:'grapheme'}):null
function drawText(ctx,t,color){
 if(!t.text)return false
 ctx.save()
 ctx.font=fontSpec(t);ctx.fillStyle=ink(t,color);ctx.textAlign='center'
 const metrics=ctx.measureText(t.text)
 const chars=segmenter?Array.from(segmenter.segment(t.text),part=>part.segment):Array.from(t.text)
 const widths=chars.map(ch=>ctx.measureText(ch).width)
 const arc=t.arc?t.bend*Math.PI/180:0
 const whole=!arc&&!t.gap
 const width=whole?metrics.width:widths.reduce((sum,w)=>sum+w,0)+(chars.length-1)*t.gap
 const fit=Math.min(1,470/Math.max(width,1))
 const rise=arc?fit*width/arc*(1-Math.cos(arc/2)):0
 t.half=Math.min(235,width/2)
 t.ascent=Math.max(t.size*.72,metrics.actualBoundingBoxAscent)-Math.min(0,rise)
 t.descent=Math.max(t.size*.17,metrics.actualBoundingBoxDescent)+Math.max(0,rise)
 ctx.translate(t.x,t.y);ctx.scale(fit,arc?fit:1)
 if(whole)ctx.fillText(t.text,0,0)
 else{
  let left=-width/2
  chars.forEach((ch,i)=>{
   const x=left+widths[i]/2,angle=arc*x/Math.max(width,1)
   ctx.save()
   if(arc){
    ctx.translate(Math.sin(angle)*width/arc,(1-Math.cos(angle))*width/arc)
    ctx.rotate(angle)
   }else ctx.translate(x,0)
   ctx.fillText(ch,0,0);ctx.restore()
   left+=widths[i]+t.gap
  })
 }
 ctx.restore()
 return t.x-t.half<205||t.x+t.half>695||t.y-t.ascent<165||t.y+t.descent>755
}
function outside({w,h,t}){
 const a=t.angle*Math.PI/180,s=Math.abs(Math.sin(a)),k=Math.abs(Math.cos(a))
 return Math.abs(t.x-450)+(w*k+h*s)/2>245||Math.abs(t.y-460)+(h*k+w*s)/2>295
}
function warnings(ctx,overflow){
 if($('guides').checked||drag){
  ctx.save();ctx.setLineDash([14,9]);ctx.lineWidth=5
  ctx.strokeStyle=overflow?'#ff9c25':'#16bca8'
  ctx.strokeRect(205,165,490,590);ctx.restore()
 }
 const low=layers.map(({img},i)=>Math.min(img.naturalWidth,img.naturalHeight)<1000?
  'รูป '+(i+1)+' ('+img.naturalWidth+' × '+img.naturalHeight+' px)':'').filter(Boolean)
 const text=[overflow?'ลายหรือข้อความเกินกรอบ ส่วนที่เกินจะถูกตัด':'',
  low.length?low.join(', ')+' อาจพิมพ์ไม่คม แนะนำอย่างน้อย 1000 px ทั้งสองด้าน':''].filter(Boolean).join(' • ')
 const bagNote=$('fileNote')
 bagNote.hidden=!text;bagNote.textContent=text
 if($('artWarning').textContent!==text){
  $('artWarning').hidden=!text;$('artWarning').textContent=text
 }
}

// Use one labeled image for the existing single-preview order API.
function faceSummary(face,i){
 return sideNames[i]+' · รูป '+face.images.length+' ภาพ\nบน '+(face.captions[0].text||'–')+'\nล่าง '+(face.captions[1].text||'–')
}
function pairedText(i){
 const text=activeFaces().map((f,n)=>sideNames[n]+' '+(f.captions[i].text||'–')).join(' / ')
 return Array.from(text).length>100?'ดูข้อความทั้งสองด้านในภาพตัวอย่าง':text
}
async function facePreview(face,i,color,credit){
 const ctx=canvas(900,900)
 let background=bases[color]
 if(i===1){
  const rear=await backFrame(color,model)
  const scale=rear.width/256,size=256*.62
  // Show the full back including the collar, with the same print scale as the model.
  const span=210
  ctx.drawImage(rear,(128-span/2)*scale,(backModels[model].y-span/2)*scale,span*scale,span*scale,0,0,900,900)
  const overlay=canvas(900,900).canvas
  paint(color,overlay,credit,face,null)
  const width=900*size/span
  ctx.drawImage(overlay,(900-width)/2,(900-width)/2,width,width)
  return ctx.canvas
 }else await background.decode()
 paint(color,ctx.canvas,credit,face,background)
 return ctx.canvas
}
async function designPreview(color,credit=true){
 const list=activeFaces().map(cloneFace)
 await document.fonts.ready
 const proofs=await Promise.all(list.map((face,i)=>facePreview(face,i,color,credit)))
 if(list.length===1)return proofs[0]
 const ctx=canvas(1800,1100)
 ctx.fillStyle='#fff';ctx.fillRect(0,0,1800,1100)
 ctx.fillStyle='#102340';ctx.textAlign='center'
 proofs.forEach((image,i)=>{
  const x=i*900
  ctx.drawImage(image,x,0)
  ctx.font='700 34px "Noto Sans Thai",Arial,sans-serif'
  ctx.fillText(sideNames[i]+' · '+list[i].images.length+' ภาพ',x+450,958)
  ctx.font='400 30px "Noto Sans Thai",Arial,sans-serif'
  list[i].captions.forEach((t,j)=>ctx.fillText((j?'ล่าง ':'บน ')+(t.text||'–'),x+450,1014+48*j,850))
 })
 return ctx.canvas
}
function refreshProofs(){
 if(!$('bag').open||p!==1||order||!items.length)return
 const wrap=document.createElement('div')
 wrap.className='proofs'
 for(const [i,face] of activeFaces().entries()){
  const figure=document.createElement('figure'),label=document.createElement('figcaption')
  label.textContent=faceSummary(face,i)
  figure.append(label);wrap.append(figure)
  if(!review&&i!==side){
   const edit=document.createElement('button')
   edit.type='button';edit.className='link';edit.textContent='แก้ไข'+sideNames[i]
   edit.onclick=()=>{if(!processing){switchSide(i);$('bag').close()}}
   figure.append(edit)
  }
  facePreview(face,i,items[0][0],true).then(image=>figure.prepend(image)).catch(()=>label.prepend('โหลดภาพไม่ได้ • '))
 }
 const old=$('summary').querySelector('.proofs')
 if(old)old.replaceWith(wrap)
 else $('summary').append(wrap)
}
function asBlob(image,type){
 return new Promise((resolve,reject)=>image.toBlob(blob=>blob?resolve(blob):reject(new Error('Canvas export failed')),type,.9))
}
function previewError(){
 const message='สร้างภาพไม่ได้ กรุณาตรวจอินเทอร์เน็ตหรือสิทธิ์เข้าถึงรูป (CORS) แล้วลองอีกครั้ง'
 if($('bag').open)$('next').prepend(message)
 else statusText(message)
}
$('saveArt').onclick=async()=>{
 if(processing)return statusText('กรุณารอประมวลผลรูปก่อนบันทึก')
 $('saveArt').disabled=true
 try{
  const blob=await asBlob(await designPreview(c),'image/png')
  const link=document.createElement('a')
  link.download='SAIJAI-'+(p===1?'duo':'front')+'.png'
  link.href=URL.createObjectURL(blob)
  document.body.append(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 }catch{previewError()}
 finally{$('saveArt').disabled=false}
}
function lineSummary(){
 const lines=['สนใจสอบถามแบบเสื้อ SAIJAI',p===4?'เสื้อเด็ก Bootleg สกรีน 1 ด้าน':catalog[p].name,colors[c]]
 const rows=[...items]
 quantities.forEach((q,i)=>{if(q)rows.push([c,i,q,p])})
 if(!rows.length)lines.push('ยังไม่ได้เลือกไซส์')
 for(const [color,i,q,group] of rows){
  lines.push((group===4?'เด็ก ':'ผู้ใหญ่ ')+colors[color]+' '+catalog[group].sizes[i].size+' × '+q)
 }
 if(p!==2)activeFaces().forEach((face,i)=>lines.push(faceSummary(face,i)))
 return lines.join('\n')
}
$('lineArt').onclick=e=>{
 if(!catalog)return e.preventDefault()
 e.currentTarget.href='https://line.me/R/oaMessage/%40saijaitshirt/?'+encodeURIComponent(lineSummary())
}
loadFace(0)
