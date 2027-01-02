const $=id=>document.getElementById(id),money=n=>'฿'+n.toLocaleString('en-US'),thai=d=>new Date(d+'T00:00:00').toLocaleDateString('th-TH',{dateStyle:'long'})
let catalog,p=0,c=0,quantities=Array(9).fill(0),items=[],images=[],order,review=false
const colors=shirtOptions.map(option=>option.label)
shirtOptions.forEach(({label,swatch},i)=>{
 const b=document.createElement('button')
 b.setAttribute('aria-label',label);b.style.background=swatch
 b.onclick=()=>choose(i);$('colors').append(b)
})
let model=0,closeView=false
const drafts=[quantities,Array(4).fill(0)]
const cartCount=()=>items.reduce((n,r)=>n+r[2],0)
const limit=()=>Math.min(10,catalog[p].limit||10)
const cartPackage=()=>items.some(r=>r[3]===0)?0:(items[0]?.[3]??p)
function ageGroup(kids){
 if(processing||!catalog||kids===(p===4))return
 let next=kids?4:$('pack').selectedIndex
 if(items.length && (next!==0&&next!==4||items.some(r=>![0,4].includes(r[3])))){
  if(!confirm('เสื้อเด็กใช้แพ็กเกจ Bootleg สกรีน 1 ด้านเท่านั้น ต้องการล้างตะกร้าเพื่อเปลี่ยนประเภทงานหรือไม่?'))return
  items=[]
 }
 storeFace();p=next
 quantities=drafts[Number(kids)]
 loadFace(0);render()
}
function setModel(i){
 model=i
 displayModel()
}
// The shirt, artwork and watermark share one camera transform.
const frame=$('modelFrame')
const stage=frame.parentElement
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
let camera
function cameraMoving(){return camera?.playState==='running'}
function frameCamera(){
 const mobile=matchMedia('(max-width:950px)').matches
 const zoom=Math.max(1.25,Math.min(stage.clientWidth*(mobile?1.7:1.58),frame.clientHeight*1.45)/frame.clientWidth)
 frame.style.setProperty('--focus-scale',zoom)
}
new ResizeObserver(frameCamera).observe(stage)
new ResizeObserver(frameCamera).observe(frame)
function focusChest(near){
 if(near===closeView)return
 frameCamera()
 const start=getComputedStyle(frame).transform
 camera?.cancel()
 closeView=near
 stage.classList.toggle('closeView',near)
 if(!reducedMotion.matches){
  const end=getComputedStyle(frame).transform
  const from=new DOMMatrix(start==='none'?undefined:start)
  const to=new DOMMatrix(end==='none'?undefined:end)
  const middle=from.translate((to.e-from.e)*.54/from.a,(to.f-from.f)*.54/from.a)
  // Only the close-up follows an arc.
  const ratio=Math.hypot(to.a,to.b)/Math.hypot(from.a,from.b)
  const mid=middle.translate(12,0).rotate(-6-Math.atan2(from.b,from.a)*180/Math.PI).scale(1+(ratio-1)*.54)
  const frames=near
   ? [{transform:start},{transform:mid.toString(),offset:.54},{transform:end}]
   : [{transform:start},{transform:end}]
  camera=frame.animate(frames,
    {duration:near?690:560,easing:'cubic-bezier(.42,0,.16,1)'})
 }
 document.querySelectorAll('.viewModes button').forEach((b,i)=>b.setAttribute('aria-pressed',near===!!i))
}
function displayModel(){
 const kids=p===4
 const names=kids?['เด็กชาย','เด็กหญิง']:['ผู้ชาย','ผู้หญิง']
 const prefix=kids?shirtOptions[c].kids:shirtOptions[c].adult
 syncSide()
 const src='assets/'+prefix+'-'+model+'.webp'
 $('modelFrame').classList.toggle('kids',kids)
 document.querySelectorAll('.ageTabs,.priceCards').forEach(group=>Array.from(group.children).forEach((button,i)=>button.setAttribute('aria-pressed',kids===!!i)))
 const hero=$('hero')
 if(hero.getAttribute('src')!==src){
  hero.setAttribute('aria-busy','true')
  hero.onload=hero.onerror=()=>hero.removeAttribute('aria-busy')
  hero.src=src
 }
 $('hero').alt=names[model]+' เสื้อคอกลม'+colors[c]
 $('modelFrame').classList.toggle('female',!!model)
 document.querySelectorAll('#models button').forEach((b,i)=>{
  b.setAttribute('aria-pressed',model===i)
  b.firstChild.alt='โมเดล'+names[i]+'สวมเสื้อ'+colors[c]
  b.setAttribute('aria-label',names[i])
  b.firstChild.src='assets/'+prefix+'-'+i+'.webp';b.lastChild.textContent=names[i]
 })
}
function choose(i){
 if(c!==i)beforeEdit()
 c=i;syncType();paint()
 displayModel()
 $('color').textContent=colors[c]
 Array.from($('colors').children).forEach((el,j)=>el.classList.toggle('on',j===c))
 $('thumbs').innerHTML=shirtOptions.map((option,j)=>'<button aria-pressed="'+(i===j)+'" onclick="choose('+j+')"><i style="background:'+option.swatch+'"></i>'+colors[j]+'</button>').join('')
}
function render(){
 $('typePanel').hidden=$('typing').hidden=p===2
 for(const name of ['top','bottom'])$('design').elements[name].parentElement.hidden=p===2
 $('hint').textContent=p===2?'แนบไฟล์แบบ 1–5 ภาพ':'แนบรูปสำหรับออกแบบ 3–5 ภาพ'
 paint()
 const product=catalog[p]
 $('title').textContent=['Bootleg Tee','Bootleg Duo','Custom Tee','DTF Tee','Kids Bootleg'][p]
 $('desc').textContent=['ออกแบบจากรูปของคุณ • Gildan Premium Cotton 100%','ออกแบบจากรูปของคุณ • สกรีนทั้งหน้าและหลัง','ส่งไฟล์ลายของคุณให้ร้านสกรีน','พิมพ์ภาพถ่ายและงานไล่เฉดสี • Gildan Premium Cotton 100%','เสื้อเด็กพร้อมออกแบบ Vintage / Bootleg • รอบอก 24–30 นิ้ว'][p]
 $('pack').hidden=p===4
 $('kidsPack').hidden=p!==4
 const range=prod=>money(prod.sizes[0].price)+'–'+money(prod.sizes.at(-1).price)
 $('price').textContent=range(catalog[$('pack').selectedIndex])
 $('kidPrice').textContent=range(catalog[4])
 $('sizes').classList.toggle('kids',p===4)
 $('sizes').innerHTML=product.sizes.map(({size,price},i)=>`
 <div class="sizebox" role="group" aria-label="ไซส์ ${size}">
 <button class="sizehead" onclick="change(${i},1)"><strong>${size}</strong>${p===4?'<span>อก '+product.sizes[i].chest+'″</span>':''}<small>${money(price)}</small></button>
 <div class="counter"><button aria-label="ลด ${size}" onclick="change(${i},-1)">${icon('minus')}</button><b>0</b><button aria-label="เพิ่ม ${size}" onclick="change(${i},1)">${icon('plus')}</button></div></div>`).join('')
 updateCounts()
}
function updateCounts(){
 const count=cartCount()
 const selectedCount=quantities.reduce((a,q)=>a+q,0)
 $('count').textContent=items.reduce((a,r)=>a+r[2],0)
 $('qty').textContent=selectedCount
 $('total').textContent=money(quantities.reduce((a,q,i)=>a+q*catalog[p].sizes[i].price,0))
 const remaining=limit()-count-selectedCount
 $('addAll').disabled=!selectedCount||remaining<0
 $('selection').textContent=quantities.map((q,i)=>q?catalog[p].sizes[i].size+' × '+q:'').filter(Boolean).join('  ·  ')||'เลือกไซส์และจำนวน'
 $('checkout').textContent=selectedCount?'เพิ่มลงตะกร้า · '+selectedCount+' ตัว · '+$('total').textContent:'เลือกไซส์เพื่อสั่งซื้อ'
 $('picker').querySelector('.basketline small').textContent=remaining<0?'กรุณาลด '+(-remaining)+' ตัว':count?'เพิ่มได้อีก '+remaining+' ตัว':'สูงสุด '+limit()+' ตัวต่อตะกร้า'
 Array.from($('sizes').children).forEach((box,i)=>{
  box.classList.toggle('chosen',quantities[i]>0)
  box.querySelector('.counter b').textContent=quantities[i]
  const [head,minus,plus]=box.querySelectorAll('button')
  minus.disabled=!quantities[i]
  head.disabled=plus.disabled=count+selectedCount>=limit()
 })
}
function change(i,delta){
 if(delta>0&&cartCount()+Number($('qty').textContent)>=limit())return alert('รวมได้สูงสุด '+limit()+' ตัวต่อตะกร้า')
 quantities[i]=Math.max(0,quantities[i]+delta)
 updateCounts()
}
$('pack').onchange=e=>{
 if(processing){e.target.selectedIndex=p;return}
 if(items.length&&!confirm('เปลี่ยนประเภทงานและล้างรายการในตะกร้าเดิม?')){e.target.selectedIndex=p;return}
 changePackage(e.target.selectedIndex)
}
function changePackage(next){
 storeFace();items=[];p=next;review=false
 loadFace(0);render()
}
function add(){
 if(order){openBag();return}
 if(!quantities.some(Boolean))return
 if(cartCount()+quantities.reduce((n,q)=>n+q,0)>limit())return openPicker()
 quantities.forEach((q,i)=>{
  if(!q)return
  const row=items.find(r=>r[0]===c&&r[1]===i&&r[3]===p)
  if(row)row[2]+=q
  else items.push([c,i,q,p])
 })
 quantities.fill(0);review=false;render();openBag()
}
function openBag(){
 if(!$('bag').open)$('bag').showModal()
 const detail=order?.detail||{p:cartPackage(),items,top:$('design').elements.top.value,bottom:$('design').elements.bottom.value,photos:images.length}
 let sum=0
 let htmlRows=''
 for(const group of [...new Set(detail.items.map(r=>r[3]??detail.p))].sort()){
  const product=catalog[group]
  let subtotal=0,rows=''
  detail.items.forEach(([color,size,q,pkg=detail.p],i)=>{
   if(pkg!==group)return
   const item=product.sizes[size],unit=detail.prices?.[i]??item.price,amount=q*unit
   subtotal+=amount
   rows+='<div class="item">'+colors[color]+' / '+item.size+'<span>'+money(unit)+' × '+q+'</span><b>'+money(amount)+'</b>'+(!order&&!review?'<button aria-label="ลบ" onclick="items.splice('+i+',1);render();openBag()">' + icon('close') + '</button>':'')+'</div>'
  })
  sum+=subtotal
  const name=group===4&&!order?product.name.replace(/ *\(1-10 ตัว\)$/,''):product.name
  htmlRows+='<div class="groupTotal">'+(group===4?'เสื้อเด็ก':'เสื้อผู้ใหญ่')+'<b>'+money(subtotal)+'</b></div><small>'+name+'</small>'+rows
 }
 $('summary').innerHTML='<h2>'+(order?'คำสั่งซื้อ '+order.id:review?'ตรวจสอบคำสั่งซื้อ':'ตะกร้าของคุณ')+'</h2>'+(htmlRows||'ยังไม่มีสินค้า')+(detail.items.length?'<h3>รวม '+detail.items.reduce((a,row)=>a+row[2],0)+' ตัว · '+money(order?.total??sum)+'<small>จัดส่งฟรี</small></h3>':'')
 if(!review&&!order&&items.length&&cartCount()<limit()&&[0,4].includes(p)&&[0,4].includes($('pack').selectedIndex)){
  const more=document.createElement('button')
  more.className='link';more.innerHTML=icon('plus')+(p===4?' เพิ่มเสื้อผู้ใหญ่แบบเดียวกัน':' เพิ่มเสื้อเด็กแบบเดียวกัน')
  more.onclick=()=>{$('bag').close();ageGroup(p!==4);openPicker()}
  $('summary').append(more)
 }
 $('design').hidden=!!order||review||!items.length
 $('next').innerHTML=''
 if(!order&&items.length&&p===1)refreshProofs()
 if(!review&&!order)return
 const brief=document.createElement('p')
 brief.textContent=detail.p===2?'ไฟล์แบบ '+detail.photos+' ภาพ':'ด้านบน '+(detail.top||'–')+' / ด้านล่าง '+(detail.bottom||'–')+' / รูป '+detail.photos+' ภาพ'
 if(order||p!==1)$('summary').append(brief)
 if(!order&&p!==1)$('summary').append(mockup(items[0][0]))
 if(!order){$('next').innerHTML='<button class="link" onclick="review=false;openBag()">แก้ไขรายละเอียด</button><p>ร้านจะเก็บข้อมูลและรูปภาพเพื่อผลิตและจัดส่งสินค้า</p><button class="primary" onclick="submitOrder()">ยืนยันและดูข้อมูลโอนเงิน</button>';return}
 let html=''
 if(order.cancelled)html='<h3>ออเดอร์นี้ถูกยกเลิกแล้ว</h3><p>กรุณาอย่าโอนเงิน หากโอนแล้วกรุณาติดต่อร้าน</p>'
 else if(!order.slip)html=`<div class="pay"><b>พร้อมเพย์ · ${money(order.total)}</b><img src="${order.qr}" alt="QR พร้อมเพย์ตามยอดคำสั่งซื้อ"><a download="${order.id}.png" href="${order.qr}">บันทึก QR</a><p>ตรวจชื่อผู้รับและยอดก่อนโอน</p><strong id="receiver"></strong></div><details><summary>โอนผ่านเลขบัญชี</summary><p id="bankDetails"></p></details><p>${order.auto?'ร้านส่งสลิปให้ SlipOK ตรวจสอบ หากตรวจไม่ได้ ร้านจะตรวจยอดให้':'ร้านจะตรวจยอดหลังได้รับสลิป'}</p>`+'<form onsubmit="event.preventDefault();sendData(\'slip\',new FormData(this))"><label>แนบสลิปหลังโอนเงิน<input type="file" required name="slip" accept="image/png,image/jpeg,image/webp"></label><button class="primary">ส่งสลิปและกรอกที่อยู่</button></form>'
 else if(!order.complete)html='<h3>'+(order.verified?'ยืนยันยอดแล้ว':'รับสลิปแล้ว รอร้านตรวจยอด')+' • ที่อยู่จัดส่ง</h3><p>เมื่อยืนยันยอดและบันทึกที่อยู่แล้ว ร้านจะส่งใบยืนยันพร้อมลิงก์ติดตามไปยังบัญชี LINE ที่เชื่อมไว้</p><form onsubmit="event.preventDefault();sendData(\'address\',new FormData(this))"><label>ชื่อผู้รับ<input name="name" autocomplete="name" maxlength="100" required></label><label>เบอร์โทร<input name="phone" type="tel" required pattern="0[0-9]{8,9}" placeholder="08xxxxxxxx"></label><label>ที่อยู่พร้อมรหัสไปรษณีย์<textarea name="address" minlength="10" maxlength="600" required></textarea></label><button class="primary">บันทึกที่อยู่</button></form>'
 else if(order.verified)html='<h3 style="color:#137348">ยืนยันการชำระเงินแล้ว • '+money(order.total)+'</h3>บันทึกที่อยู่แล้ว<p>เริ่มคิว '+thai(order.dates[0])+'</p><h3>ส่งแบบ '+thai(order.dates[1])+'</h3>เริ่มจัดส่ง '+thai(order.dates[2])+'<p><button class="link" onclick="sendData(\'restore\')">ดูสถานะล่าสุด</button></p>'
 else html=`<h3>ยังไม่ยืนยันการชำระเงิน</h3><p>บันทึกที่อยู่แล้ว กรุณาอย่าโอนซ้ำ</p><p id="result" role="status"></p><button class="primary" onclick="sendData('status')">อัปเดตสถานะ</button>`
 $('next').innerHTML=html+'<p><a target="_blank" rel="noopener noreferrer" href="https://line.me/R/oaMessage/%40saijaitshirt/?'+encodeURIComponent('สอบถามออเดอร์ '+order.id)+'">ติดต่อร้านทาง LINE '+icon('external')+'</a></p><button onclick="resetOrder()">เริ่มออเดอร์ใหม่</button>'
 if(order.verified&&order.complete){const link=document.createElement('a');link.href='track.html#'+order.id;link.textContent='ติดตามพัสดุและเปิดแจ้งเตือน ›';$('next').prepend(link)}
 if(order.verified&&order.stage){const note=document.createElement('h3');note.textContent=order.stage.filter(Boolean).join(' • ');$('next').prepend(note)}
 if($('result'))$('result').textContent=order.statusMessage|| (order.auto?'กดอัปเดตเพื่อตรวจสลิปเดิมอีกครั้ง':'รอร้านตรวจยอด')
 if(!order.verified&&!order.cancelled&&order.slip){
  const retry=['invalid','duplicate','rejected'].includes(order.slipStatus)
  if(retry){
   const section=document.createElement('div')
   const message=document.createElement('p')
   message.textContent=(order.slipRejectReason||'สลิปไม่ผ่านการตรวจสอบ')+' กรุณาแนบสลิปใหม่โดยไม่ต้องโอนซ้ำ'
   const form=document.createElement('form')
   form.innerHTML='<input type="file" required name="slip" accept="image/png,image/jpeg,image/webp"><button class="primary">ส่งสลิปใหม่</button>'
   form.onsubmit=e=>{e.preventDefault();sendData('slip',new FormData(form))}
   section.append(message,form);$('next').prepend(section)
  }
  if($('result')&&(retry||order.slipStatus==='flagged'))$('result').textContent='กรุณาอย่าโอนซ้ำ หากมีข้อสงสัยให้ติดต่อร้าน'
 }
 if(!order.slip&&!order.cancelled){
  $('receiver').textContent=order.bank[1]
  $('bankDetails').textContent=order.bank.join(' · ')
 }
}
function resetOrder(){
 if(confirm('จดเลขออเดอร์ไว้แล้วใช่ไหม? การเริ่มใหม่จะล้างลิงก์ติดตามจากเครื่องนี้ แต่ไม่ยกเลิกออเดอร์เดิม')){localStorage.removeItem('sj');location.reload()}
}
$('files').onchange=e=>{
 let selected=[...e.target.files];e.target.value=''
 if(selected.length+orderPhotos().length>5||selected.some(f=>f.size>8388608))return alert('แนบได้ไม่เกิน 5 รูป รูปละ 8 MB')
 if(selected.some(f=>!["image/png","image/jpeg","image/webp"].includes(f.type)))return alert("กรุณาใช้ JPG, PNG หรือ WebP")
 processFiles(selected)
}
function showImages(){
 refreshProofs()
 $('photos').replaceChildren()
 images.forEach((file,i)=>{
 let b=document.createElement('button'),im=new Image()
 b.type='button';b.setAttribute('aria-label','ลบรูป '+(i+1));b.innerHTML=icon('close');im.src=URL.createObjectURL(file);im.onload=()=>URL.revokeObjectURL(im.src)
 b.prepend(im);b.onclick=()=>{removeLayer(i)};$('photos').append(b)
 })
}
$('design').onsubmit=e=>{
 e.preventDefault()
 if(processing)return
 const count=orderPhotos().length
 if(count>5)return alert('กรุณาลดรูปทั้งสองด้านให้เหลือรวมไม่เกิน 5 รูป')
 if(count<(p===2?1:3))return alert(p===2?'กรุณาแนบไฟล์แบบ':'กรุณาแนบรูปอย่างน้อย 3 ภาพ')
 review=true;openBag()
}
async function submitOrder(){
 document.getElementById("next").querySelector('button.primary').disabled=true
 let data=new FormData($('design'))
 data.set('items',JSON.stringify(items));data.set('p',cartPackage())
 orderPhotos().forEach(f=>data.append('photo',f))
 if(p===2){data.delete('top');data.delete('bottom')}
 try{
  if(p===1){
   data.set('top',pairedText(0));data.set('bottom',pairedText(1))
  }
  const preview=await designPreview(items[0][0],false)
  data.append('preview',await asBlob(preview,'image/jpeg'),'preview.jpg')
 }catch{openBag();return previewError()}
 try{
  const quote=items.reduce((sum,[,size,n,g=cartPackage()])=>sum+n*catalog[g].sizes[size].price,0)
  data.set('quote',quote)
  const previewBytes=await data.get('preview').arrayBuffer()
  const previewId=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',previewBytes)))
  const fingerprint=JSON.stringify([items,data.get('p'),data.get('top'),data.get('bottom'),quote,
   previewId,orderPhotos().map(f=>[f.name,f.size,f.lastModified])])
  let saved=JSON.parse(sessionStorage.getItem('pendingShop')||'null')
  if(!saved||saved.fingerprint!==fingerprint){
   const token=Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
   saved={token,fingerprint}
   sessionStorage.setItem('pendingShop',JSON.stringify(saved))
  }
  data.set('checkoutKey',saved.token)
  await sendData('create',data)
 }catch{alert('ไม่สามารถเก็บข้อมูลคำสั่งซื้อ กรุณาเปิดการจัดเก็บข้อมูลในเบราว์เซอร์')}
 if(!order)openBag()
}
let busy=false
async function sendData(action,data=new FormData()){
 if(busy)return
 busy=true
 const feedback=action==='status'&&$('result')
 if(feedback)feedback.textContent='กำลังตรวจสอบสลิป…'
 $('next').inert=true
 const msg=document.createElement('p');msg.textContent=action==='status'?'กำลังตรวจสอบสลิป…':'กำลังบันทึก…';if(!feedback)$('next').prepend(msg)
 try{
 data.set('action',action)
 if(['create','address','status','slip'].includes(action)){
  try{
   const user=JSON.parse(localStorage.getItem('sj-line-session-v2'))
   if(user?.profile?.userId&&user.expiresAt>Date.now()/1000){
    data.set('lineSession',user.session);data.set('lineUser',user.profile.userId)
   }
  }catch{}
 }
 if(action!=='create'&&action!=='recover'){let saved=JSON.parse(localStorage.sj);data.set('id',saved.id);data.set('token',saved.token)}
 const r=await fetch('https://saijai-t-shirt-bot-production.up.railway.app/api/design/order',{method:'POST',headers:{'X-Shop':'saijai'},body:data,signal:action==='status'?AbortSignal.timeout(32000):undefined})
 if(action==='recover'&&r.status===404)return
 if(action==='create'&&r.status===409)throw Error('ราคาเปลี่ยน กรุณาโหลดสินค้าใหม่และตรวจยอดก่อนยืนยัน')
 if(!r.ok&&r.headers.get('content-type')?.includes('application/json'))throw Error((await r.json()).error)
 if(!r.ok)throw Error(r.status===413?'ภาพใหญ่เกินกำหนด':'ตรวจสอบข้อมูลและไฟล์ภาพอีกครั้ง')
 order=await r.json()
 if(action==='status'&&!order.verified){order.statusMessage=new Date().toLocaleTimeString('th-TH')+' • '+(order.retryPending?'กำลังรอตรวจสลิปซ้ำอัตโนมัติ กรุณาอย่าโอนซ้ำ':'ยังรอร้านตรวจยอดโอน')}
 localStorage.sj=JSON.stringify({id:order.id,token:order.token})
 if(['create','recover'].includes(action))sessionStorage.removeItem('pendingShop')
 if(order.verified&&order.complete){
  localStorage.setItem('sj:'+order.id,localStorage.sj)
  if(action!=='restore'){location.assign('track.html#'+order.id);return}
 }
 $('count').textContent=order.detail.items.reduce((a,x)=>a+x[2],0)
 $('design').reset();past.length=future.length=0;clearStudio()
 openBag();$('bag').scrollTop=0
 }catch(e){if(feedback)feedback.textContent=e instanceof TypeError||e.name==='TimeoutError'?'เชื่อมต่อไม่ได้ กรุณาลองอีกครั้ง':e.message;else alert(e.message)}finally{busy=false;msg.remove();$('next').inert=false}
}
// Wait for the designer controls to initialize even with a cached catalog.
document.addEventListener('DOMContentLoaded',()=>{
 fetch('https://saijai-t-shirt-bot-production.up.railway.app/api/design/data').then(r=>r.json()).then(d=>{
  catalog=d.catalog;choose(0);render()
  document.fonts.ready.then(()=>paint())
  $('date').textContent='รอบส่งแบบถัดไป '+thai(d.dates[1])+' • แก้แบบได้ 1 ครั้ง'
  if(localStorage.sj)sendData('restore')
  else if(sessionStorage.pendingShop){
   const recovery=new FormData()
   recovery.set('token',JSON.parse(sessionStorage.pendingShop).token)
   sendData('recover',recovery)
  }
 })
})

const picker=$('picker')
function alignPicker(){
 if(!picker.open)return
 if(matchMedia('(max-width:800px)').matches){
  picker.removeAttribute('style')
  return
 }
 const trigger=$('sizeTrigger')
 picker.style.width=Math.max(350,trigger.offsetWidth)+'px'
 const height=picker.offsetHeight
 const r=trigger.getBoundingClientRect()
 const top=r.bottom+height+16<=innerHeight?r.bottom+8:
  r.top>=height+16?r.top-height-8:(innerHeight-height)/2
 picker.style.left=Math.min(r.left,innerWidth-picker.offsetWidth-16)+'px'
 picker.style.top=Math.max(8,top)+'px'
}
function openPicker(){
 if(order)return openBag()
 if(!catalog)return
 if(cartCount()>=limit())return openBag()
 if(orderPhotos().length){
  const photo=new Image()
  photo.id='pickPhoto'
  const face=storeFace()[side]
  photo.alt=sideNames[side]+' · '+colors[c]
  facePreview(face,side,c,true).then(image=>{
   if(!picker.open||$('pickPhoto'))return
   photo.src=image.toDataURL()
   picker.querySelector('.pickHead').prepend(photo)
  }).catch(previewError)
 }
 $('pickLabel').textContent=$('title').textContent+' · '+colors[c]
 $('sizeTrigger').setAttribute('aria-expanded','true')
 picker.showModal()
 alignPicker()
}
picker.onclose=()=>{
 $('pickPhoto')?.remove()
 $('sizeTrigger').setAttribute('aria-expanded','false')
}
picker.onclick=e=>{
 if(e.target!==picker)return
 const r=picker.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)picker.close()
}
window.addEventListener('resize',alignPicker)

// Keep browser zoom gestures separate from the artwork controls.
document.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)e.preventDefault()
},{passive:false})
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&['+','=','-','0'].includes(e.key))e.preventDefault()
})
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
