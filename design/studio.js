function icon(name){
 return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`
}
const measures=[[34.6,25.2],[37,26.4],[39.4,27.6],[41.7,28.7],[44,29.5],[46.4,30.3],[48.8,31.1],[51.8,32.6],[55.8,33.8]]
// Fill in confirmed garment lengths in inches, keyed by size.
const kidsLengthInches={S:null,M:null,L:null,XL:null}
function chart(cm=false){
 if(!catalog)return
 const kids=p===4,unit=cm?'ซม.':'นิ้ว'
 const format=value=>value==null?'—':cm?(value*2.54).toFixed(1):value
 const gallery=$('gallery'),work=$('work')
 gallery.querySelector('h2').textContent='ตารางไซส์'+(kids?'เสื้อเด็ก':'เสื้อผู้ใหญ่')
 work.classList.toggle('kids',kids)
 const hint=kids
  ?'วางเสื้อตัวที่ใส่พอดีให้เรียบ แล้ววัดจากรักแร้ถึงรักแร้<br>นำความกว้างที่ได้คูณ 2 เพื่อเทียบรอบอก'
  :'วัดเสื้อตัวที่ใส่พอดีจากรักแร้ถึงรักแร้ แล้วคูณ 2 เพื่อเทียบรอบอก<br>วัดความยาวจากไหล่ถึงชายเสื้อ'
 work.innerHTML=`<p>${hint}</p>
  <button type="button" class="link">เปลี่ยนเป็น${cm?'นิ้ว':'เซนติเมตร'}</button>
  <table aria-labelledby="chartTitle">
   <thead><tr>
    <th scope="col">ไซส์</th>
    <th scope="col">รอบอก (${unit})</th>
    <th scope="col">${kids?'ความยาว':'ยาว'} (${unit})</th>
    ${kids?'<th scope="col">ราคา</th>':''}
   </tr></thead>
   <tbody></tbody>
  </table>
  <p>แตะแถวเพื่อเพิ่มไซส์นั้น 1 ตัว</p>`
 work.querySelector('.link').onclick=()=>chart(!cm)
 const body=work.querySelector('tbody')
 catalog[p].sizes.forEach(({size,chest,price},i)=>{
  const values=kids?[chest,kidsLengthInches[size]]:measures[i]
  const row=body.insertRow()
  row.classList.toggle('on',quantities[i]>0)
  const button=document.createElement('button')
  button.type='button'
  button.textContent=size
  button.setAttribute('aria-label','เพิ่มไซส์ '+size+' 1 ตัว')
  row.insertCell().append(button)
  for(const value of values)row.insertCell().textContent=format(value)
  if(kids)row.insertCell().textContent=money(price)
  row.onclick=()=>{change(i,1);gallery.close()}
 })
 if(!gallery.open)gallery.showModal()
}
let layers=[],stack=[],current=null
const art=document.getElementById('art')
const bases=[0,1].map(i=>{let im=new Image();im.src='assets/tee'+i+'.webp';return im})
const captions=[{id:'above',x:450,y:230},{id:'below',x:450,y:718}]
function constrainCaption(t,x,y){
 t.x=Math.max(205+t.half,Math.min(695-t.half,x))
 t.y=Math.max(165+t.ascent,Math.min(755-t.descent,y))
}
function paint(color=c,target=art,credit=true){
 const ctx=target.getContext('2d')
 ctx.clearRect(0,0,900,900)
 if(target!==art)ctx.drawImage(bases[color],0,0,900,900)
 ctx.save();ctx.beginPath();ctx.rect(205,165,490,590);ctx.clip()
 for(const piece of pieces())drawPiece(ctx,piece)
 if(p!==2){
 ctx.fillStyle=color?'black':'white';ctx.font='bold 58px "Noto Sans Thai",Arial,sans-serif';ctx.textAlign='center'
 for(const t of captions){
  const text=$(t.id).value
  const m=ctx.measureText(text)
  t.half=Math.min(235,m.width/2)
  t.ascent=Math.max(42,m.actualBoundingBoxAscent)
  t.descent=Math.max(10,m.actualBoundingBoxDescent)
  constrainCaption(t,t.x,t.y)
  ctx.fillText(text,t.x,t.y,470)
 }
 }
 ctx.restore()
 if(target===art)art.style.pointerEvents=stack.length||(p!==2&&captions.some(t=>$(t.id).value.trim()))?'auto':'none'
 if(credit){
  ctx.save()
  ctx.translate(450,450);ctx.rotate(-.12)
  ctx.font='italic 900 43px "Noto Sans Thai",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.strokeStyle='rgba(0,0,0,.34)';ctx.lineWidth=3
  ctx.fillStyle='rgba(255,255,255,.57)'
  ctx.strokeText('SAIJAI T-SHIRT',0,0);ctx.fillText('SAIJAI T-SHIRT',0,0)
  ctx.restore()
 }
}
function mockup(color,credit=true){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=900;paint(color,canvas,credit);return canvas
}

const ornaments=[
 ['circle','วงกลม',450,430,45],['Fire-L','ไฟซ้าย',350,570,31],['Fire-R','ไฟขวา',550,570,31],
 ['Thunder-L','สายฟ้าซ้าย',330,435,49],['Thunder-R','สายฟ้าขวา',570,435,49],
 ['wing-l','ปีกซ้าย',345,465,32],['wing-r','ปีกขวา',555,465,32]
]
for(const [key,name,x,y,size] of ornaments){
 const b=document.createElement('button'),img=new Image()
 img.src='assets/mack/'+key+'.png';img.alt='ลาย'+name
 b.setAttribute('aria-label','เพิ่มลาย'+name)
 b.append(img,name);document.getElementById('fx').append(b)
 b.onclick=async()=>{
  try{await img.decode()}catch{return statusText('โหลดลายไม่ได้ กรุณาลองอีกครั้ง')}
  if(stack.filter(l=>l.key).length>=20)return statusText('เพิ่มลายตกแต่งได้สูงสุด 20 ชิ้น')
  current={img,key,name,x,y,size,angle:0,strength:100}
  if(key==='circle')stack.unshift(current)
  else stack.push(current)
  syncTools()
 }
}
function toggleLock(layer){
 layer.locked=!layer.locked
 if(layer.id){
  const i=captions.indexOf(layer)
  const btn=document.querySelectorAll('.textLock')[i]
  btn.innerHTML=icon(layer.locked?'lock':'unlock')
  btn.setAttribute('aria-pressed',!!layer.locked)
  btn.setAttribute('aria-label',(layer.locked?'ปลดล็อก':'ล็อก')+'ข้อความ'+(i?'ด้านล่าง':'ด้านบน'))
  $(layer.id).readOnly=layer.locked
  $('design').elements[i?'bottom':'top'].readOnly=layer.locked
 }else syncTools()
}
function selected(){return current}
function adjust(prop,v){
 if(current.locked)return
 current[prop]=v
 if(prop==='color'){current.colored=null;$('tint').value=v||originalColor()}
 paint()
}
function originalColor(){return current.key?.startsWith('wing')?'#ffffff':'#ff3399'}
function shiftPiece(step){
 const i=stack.indexOf(current),j=i+step
 if(j<0||j>=stack.length||current.locked||stack[j].locked)return
 ;[stack[i],stack[j]]=[stack[j],stack[i]]
 syncTools()
}
function syncTools(){
 if(!stack.includes(current))current=stack.at(-1)
 $('tools').hidden=!current
 art.style.pointerEvents=current?'auto':'none'
 $('layers').replaceChildren()
 for(const l of stack){
  const b=document.createElement('button'),im=new Image()
  b.className=l===current?'on':''
  im.src=l.img.src;im.alt=l.name||'รูป '+(layers.indexOf(l)+1);b.title=im.alt+(l.locked?' (ล็อกแล้ว)':'');b.classList.toggle('locked',!!l.locked)
  if(l.locked)b.innerHTML=icon('lock')
  b.append(im);b.onclick=()=>{current=l;syncTools()};$('layers').append(b)
 }
 if(current){
  const locked=!!current.locked
  $('lockLayer').innerHTML=icon(locked?'lock':'unlock')+(locked?' ปลดล็อกเลเยอร์':' ล็อกเลเยอร์')
  $('lockLayer').setAttribute('aria-pressed',locked)
  $('tools').querySelectorAll('input,button:not(#lockLayer)').forEach(b=>{if(!b.closest('#layers'))b.disabled=locked})
  const index=stack.indexOf(current)
  $('back').disabled=locked||!index||!!stack[index-1]?.locked
  $('front').disabled=locked||index===stack.length-1||!!stack[index+1]?.locked
  $('palette').hidden=!current.key
  $('tint').value=current.color||originalColor()
  $('power').hidden=!current.key
  $('strength').value=current.strength??100
  $('clean').parentElement.hidden=!!current.key
  $('clean').disabled=locked||!current.cut
  $('clean').checked=!!current.clean
  $('scale').value=current.size;$('angle').value=current.angle
  $('deletePart').textContent='ลบ'+(current.name||'รูป')
 }
 paint()
}
async function importFiles(files){
 let incoming=[]
 try{
 for(const file of files){
 const img=new Image();img.src=URL.createObjectURL(file);await img.decode()
 if(img.naturalWidth*img.naturalHeight>25000000)throw Error()
 incoming.push({img,x:450,y:450,size:36,angle:0})
 }
 }catch{return alert('โปรดเลือกไฟล์ภาพ JPG, PNG หรือ WebP ไม่เกิน 25 ล้านพิกเซล')}
 if(images.length+files.length>5)return
 incoming.forEach((l,i)=>{
 const k=layers.length
 if(k){l.x=[450,330,570,330,570][k];l.y=k<3?340:570;l.size=22}
 layers.push(l);images.push(files[i]);stack.push(l);current=l
 })
 syncTools();showImages()
}
function removeLayer(i){
 const l=layers[i]
 if(l.locked)return alert('ปลดล็อกเลเยอร์ภาพก่อนลบ')
 stack=stack.filter(t=>t!==l)
 URL.revokeObjectURL(l.img.src);layers.splice(i,1);images.splice(i,1);syncTools();showImages()
}
function deletePart(){
 if(!current.key)return removeLayer(layers.indexOf(current))
 stack=stack.filter(t=>t!==current);syncTools()
}
function resetLayer(){Object.assign(current,{x:450,y:450});syncTools()}
function artwork(t){
 if(!t.key||!t.color)return t.clean?t.cut:t.img
 if(t.colored)return t.colored
 // Keep original opacity, highlights and texture while mapping the pink ink to the selected color.
 const scale=640/Math.max(t.img.naturalWidth,t.img.naturalHeight)
 const ctx=canvas(Math.round(t.img.naturalWidth*scale),Math.round(t.img.naturalHeight*scale))
 const {width:w,height:h}=ctx.canvas
 ctx.drawImage(t.img,0,0,w,h)
 const frame=ctx.getImageData(0,0,w,h),d=frame.data
 const rgb=t.color.slice(1).match(/../g).map(v=>parseInt(v,16))
 for(let i=0;i<d.length;i+=4){
  if(!d[i+3])continue
  const light=t.key.startsWith('wing')?0:Math.min(d[i],d[i+1],d[i+2])/255
  const shade=Math.max(d[i],d[i+1],d[i+2])/255
  for(let k=0;k<3;k++)d[i+k]=255*light+(shade-light)*rgb[k]
 }
 ctx.putImageData(frame,0,0);t.colored=ctx.canvas;return t.colored
}
function pieces(){
 return stack.map(t=>{
  const scale=t.size*9/Math.max(t.img.naturalWidth,t.img.naturalHeight)
  return {id:t.key,t,image:artwork(t),w:t.img.naturalWidth*scale,h:t.img.naturalHeight*scale}
 })
}
function drawPiece(ctx,{id,t,image,w,h}){
 if(image.naturalWidth===0)return
 ctx.save()
 ctx.translate(t.x,t.y)
 ctx.rotate(t.angle*Math.PI/180)
 if(id)ctx.globalAlpha=t.strength/100
 ctx.drawImage(image,-w/2,-h/2,w,h)
 ctx.restore()
}
const probe=canvas(1,1)
function hit(x,y){
 if(x<205||x>695||y<165||y>755)return
 if(p!==2){
  for(const t of [...captions].reverse()){
   if(!t.locked&&$(t.id).value.trim()&&Math.abs(x-t.x)<=t.half+8&&y>=t.y-t.ascent-8&&y<=t.y+t.descent+8)return {t,caption:true}
  }
 }
 for(const piece of pieces().reverse()){
  if(piece.t.locked)continue
  probe.resetTransform()
  probe.clearRect(0,0,1,1)
  probe.translate(-x,-y)
  drawPiece(probe,piece)
  if(probe.getImageData(0,0,1,1).data[3]>28)return piece
 }
}
function point(e){
 const r=art.getBoundingClientRect()
 return [(e.clientX-r.left)*900/r.width,(e.clientY-r.top)*900/r.height]
}
let drag
art.onpointerdown=e=>{
 if(!e.isPrimary||cameraMoving())return
 const [x,y]=point(e),piece=hit(x,y)
 if(!piece)return
 if(piece.caption){
  drag={caption:true,t:piece.t,dx:x-piece.t.x,dy:y-piece.t.y}
  art.setPointerCapture(e.pointerId)
  return
 }
 current=piece.t
 drag={t:piece.t,dx:x-piece.t.x,dy:y-piece.t.y}
 art.setPointerCapture(e.pointerId);syncTools()
}
art.onpointermove=e=>{
 if(!drag||drag.t.locked||!art.hasPointerCapture(e.pointerId))return
 const [x,y]=point(e)
 if(drag.caption){constrainCaption(drag.t,x-drag.dx,y-drag.dy);paint();return}
 drag.t.x=Math.max(220,Math.min(680,x-drag.dx))
 drag.t.y=Math.max(180,Math.min(740,y-drag.dy))
 paint()
}
art.onlostpointercapture=()=>{drag=null}
document.getElementById('scale').oninput=e=>{selected().size=+e.target.value;paint()}
document.getElementById('angle').oninput=e=>{selected().angle=+e.target.value;paint()}
for(const [id,name] of [['above','top'],['below','bottom']]){
 const a=document.getElementById(id),b=document.getElementById('design').elements[name]
 a.oninput=()=>{b.value=a.value;paint()};b.oninput=()=>{a.value=b.value;paint()}
}
const decorToggle=document.getElementById('fxToggle')
const decorPanel=document.getElementById('fxPanel')
decorToggle.onclick=()=>{
 decorPanel.inert=!decorPanel.inert
 decorToggle.setAttribute('aria-expanded',String(!decorPanel.inert))
}
