// Uses the same authenticated session as Admin Inbox. Customer links are copied, never auto-posted.
const orderChannels=['LINE','Facebook','Instagram','TikTok','แชทเว็บ','อื่น ๆ']
function orderNotice(result){
 const line={accepted:'LINE รับใบเสร็จแล้ว',failed:'ส่งใบเสร็จ LINE ไม่สำเร็จ',unlinked:'ยังไม่ได้ผูก LINE'}
 return [result.replay?'พบออเดอร์เดิม': 'สร้างออเดอร์แล้ว',result.id,result.verified?'ชำระแล้ว':'รอตรวจยอด',line[result.line],result.warning].filter(Boolean).join(' · ')
}

function manualForm(room,done){
 if(me?.role!=='admin'||$('manualOrder'))return
 const dialog=document.createElement('dialog')
 dialog.id='manualOrder'
 dialog.setAttribute('aria-labelledby','manualTitle')
 dialog.innerHTML=`
 <form>
  <div class="moHead"><div><h2 id="manualTitle">สร้างออเดอร์</h2><small id="moRoom">รับคำสั่งซื้อแทนลูกค้า</small></div>
   <button type="button" aria-label="ปิด" id="moClose">×</button></div>
  <div class="moBody">
   <fieldset><legend>ข้อมูลผู้รับ</legend>
    <div class="moPair"><label>ช่องทาง<select name="channel"></select></label>
    <label>เบอร์โทร<input name="phone" type="tel" autocomplete="off" inputmode="tel" required pattern="0[0-9]{8,9}" maxlength="10" placeholder="08XXXXXXXX"></label></div>
    <label>ชื่อผู้รับ<input name="name" autocomplete="off" required maxlength="100"></label>
    <label>ที่อยู่พร้อมรหัสไปรษณีย์<textarea name="address" required minlength="10" maxlength="600" rows="2" autocomplete="off"></textarea></label>
   </fieldset>
   <fieldset><legend>สินค้า</legend>
    <div id="moItems"></div>
    <button type="button" id="moAdd">＋ เพิ่มสินค้า / ไซส์</button>
    <div class="moPair"><label>ข้อความด้านบน<input name="top" maxlength="100"></label><label>ข้อความด้านล่าง<input name="bottom" maxlength="100"></label></div>
    <label>รูปอ้างอิง (ถ้ามี)<input name="photo" type="file" multiple accept="image/jpeg,image/png,image/webp"></label>
    <small>สูงสุด 5 รูป · JPG, PNG หรือ WebP ไม่เกินรูปละ 8 MB</small>
   </fieldset>
   <fieldset><legend>สรุปยอด</legend>
    <div class="moPair"><label>ส่วนลด (บาท)<input name="discount" type="number" inputmode="numeric" required min="0" max="999999" value="0"></label>
    <label>ค่าจัดส่ง (บาท)<input name="shipping" type="number" inputmode="numeric" required min="0" max="999999" value="0"></label></div>
    <label>การชำระเงิน<select name="payment">
     <option value="pending">รอชำระเงิน · สร้างลิงก์ QR</option>
     <option value="slip">แนบสลิปให้ SlipOK ตรวจ</option>
     <option value="paid">ตรวจเงินเข้าแล้ว · ยืนยันเอง</option>
    </select></label>
    <label id="moSlip" hidden><span id="moSlipTitle">สลิปโอนเงิน</span><input name="slip" type="file" accept="image/jpeg,image/png,image/webp">
    <small id="moEarly">หากโอนก่อนเปิดออเดอร์ ให้ร้านตรวจเงินเข้าและยืนยันเองหลังบันทึก</small></label>
    <label id="moPaid" hidden><input name="confirmed" type="checkbox" value="yes"> ตรวจสอบยอดเงินเข้าบัญชีร้านแล้ว</label>
    <small id="moLine" hidden>เมื่อยืนยันยอดแล้ว ระบบจะส่งใบเสร็จและลิงก์ติดตามไปยัง LINE ของห้องนี้</small>
   </fieldset>
  </div>
  <div class="moFoot"><div id="moError" role="status">กำลังโหลดสินค้า…</div>
   <div class="moRow"><div><small id="moSum"></small><strong id="moTotal"></strong></div>
    <button id="moSave" disabled>สร้างออเดอร์</button></div></div>
 </form>`
 document.body.append(dialog)
 const form=dialog.querySelector('form'),f=form.elements
 const lineRoom=room?.source==='line'
 $('moLine').hidden=!lineRoom
 orderChannels.forEach(label=>f.channel.add(new Option(label,label)))
 if(room){
  $('moRoom').textContent='จากแชท '+room.customer_name
  f.namedItem('name').value=(room.customer_name||'').replace(/^LINE OA · /,'')
  f.channel.value=lineRoom?'LINE':'แชทเว็บ'
  f.channel.disabled=lineRoom
 }
 let catalog,busy=false
 const requestId=crypto.randomUUID()
 const money=n=>'฿'+n.toLocaleString('th-TH')
 const rows=()=>Array.from($('moItems').children)
 function items(){
  return rows().map(row=>['color','size','qty','group'].map(key=>Number(row.querySelector('.'+key).value)))
 }
 function calculate(){
  let count=0,subtotal=0
  items().forEach(([color,size,qty,group],i)=>{
   const price=catalog[group].sizes[size].price
   rows()[i].querySelector('small').textContent=money(price)+' × '+qty+' = '+money(price*qty)
   rows()[i].querySelector('button').disabled=rows().length===1
   count+=qty;subtotal+=price*qty
  })
  const total=subtotal-Number(f.discount.value)+Number(f.shipping.value)
  $('moSum').textContent=count+' ตัว · สินค้า '+money(subtotal)
  $('moTotal').textContent='สุทธิ '+money(total)
  $('moAdd').disabled=count>=10||rows().length>=10
  const error=count>10?'รวมได้สูงสุด 10 ตัว':Number(f.discount.value)>subtotal||total<=0?'ตรวจสอบส่วนลดและยอดสุทธิ':''
  $('moError').textContent=error
  $('moSave').disabled=busy||!!error||!catalog
  return total
 }
 function addItem(){
  const row=document.createElement('div')
  row.className='moItem'
  row.innerHTML=`<select class="group" aria-label="ประเภทเสื้อ"></select>
    <div class="moVariants"><label>สี<select class="color"><option value="0">ดำ</option><option value="1">ขาว</option></select></label>
    <label>ไซส์<select class="size"></select></label>
    <label>จำนวน<input class="qty" type="number" required inputmode="numeric" value="1" min="1" max="10"></label></div>
    <div class="moRow"><small></small><button type="button">ลบรายการ</button></div>`
  const group=row.querySelector('.group'),size=row.querySelector('.size')
  catalog.forEach((p,i)=>group.add(new Option(p.name.replace(/ *\\(1-15 ตัว\\)$/,''),i)))
  function sizes(){
   size.replaceChildren()
   catalog[group.value].sizes.forEach((s,i)=>size.add(new Option(s.size,i)))
  }
  sizes()
  group.oninput=sizes
  row.querySelector('button').onclick=()=>{row.remove();calculate()}
  $('moItems').append(row)
  calculate()
 }
 function paymentFields(){
  const slip=f.payment.value==='slip',paid=f.payment.value==='paid'
  $('moSlip').hidden=f.slip.disabled=!slip&&!paid
  $('moEarly').hidden=!slip
  $('moSlipTitle').textContent=paid?'เก็บรูปสลิป (ถ้ามี) · ยืนยันเองโดยไม่ตรวจ SlipOK':'สลิปโอนเงิน'
  $('moPaid').hidden=f.confirmed.disabled=!paid
  f.slip.required=slip;f.confirmed.required=paid
 }
 paymentFields()
 form.oninput=e=>{
  if(e.target!==f.confirmed)f.confirmed.checked=false
  paymentFields()
  if(catalog)calculate()
 }
 $('moAdd').disabled=true
 $('moAdd').onclick=addItem
 $('moClose').onclick=()=>{if(!busy)dialog.close()}
 dialog.oncancel=e=>{if(busy)e.preventDefault()}
 dialog.onclose=()=>dialog.remove()
 dialog.showModal()
 fetch(API.replace(/inbox$/,'design/data'),{cache:'no-store'}).then(r=>r.json()).then(data=>{
  if(!dialog.open)return
  catalog=data.catalog;addItem()
 }).catch(()=>{if(dialog.open)$('moError').textContent='โหลดสินค้าไม่สำเร็จ กรุณาเปิดใหม่'})
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy||!catalog)return
  const total=calculate()
  if($('moSave').disabled)return
  const photos=Array.from(f.photo.files)
  if(photos.length>5||[...photos,...(f.slip.disabled?[]:f.slip.files)].some(file=>file.size>8388608)){
   $('moError').textContent='รูปอ้างอิงสูงสุด 5 รูป ไฟล์ละไม่เกิน 8 MB';return
  }
  const data=new FormData(form)
  if(!photos.length)data.delete('photo')
  if(!f.slip.files.length)data.delete('slip')
  data.set('requestId',requestId);data.set('channel',f.channel.value)
  data.set('total',total);data.set('items',JSON.stringify(items()))
  if(room)data.set('conversation',room.id)
  busy=true;form.inert=true;$('moSave').disabled=true
  $('moError').textContent='กำลังบันทึก…'
  try{
   const result=await api('/web-orders/manual',{method:'POST',body:data})
   if(dialog.open){dialog.close();done(result)}
  }catch(error){
   if(!dialog.open)return
   busy=false;form.inert=false;$('moSave').disabled=false
   $('moError').textContent=error.message
  }
 }
}

function manualLinks(box,row,add,result){
 const i=row.info
 if(!i.manualKey)return
 if(!i.verified||!i.address)add(box,'small','ลิงก์ชำระเงินและกรอกที่อยู่ใช้ได้ 7 วัน · กดคัดลอกเพื่อออกลิงก์ใหม่')
 add(box,'p','สินค้า ฿'+i.subtotal+' · ส่วนลด ฿'+i.discount+' · ส่ง ฿'+i.shipping)
 if(!i.verified&&!i.slipStatus)add(box,'p',i.slip?'รับสลิปแล้ว · รอตรวจยอด':'รอชำระเงิน')
 const panel=add(box,'div','')
 panel.className='two'
 if(i.designNote)add(box,'p','หมายเหตุงานออกแบบ · '+i.designNote)
 const view=add(panel,'button',!i.address?'เปิดลิงก์กรอกที่อยู่':i.verified?'เปิดหน้าติดตาม':i.slip?'ตรวจสถานะ':'เปิด QR ชำระเงิน')
 const copy=add(panel,'button','คัดลอกข้อความพร้อมลิงก์')
 const getLink=()=>api('/web-orders/'+row.id+'/customer-link')
 view.onclick=async()=>{
  const tab=window.open('about:blank','_blank')
  if(tab)tab.opener=null
  try{
   const {url}=await getLink()
   if(tab)tab.location.replace(url)
   else{const a=add(result,'a','แตะเพื่อเปิดลิงก์');a.href=url;a.target='_blank';a.rel='noopener'}
  }catch(e){tab?.close();result.textContent=e.message}
 }
 copy.onclick=async()=>{
  try{
   const {text}=await getLink()
   try{await navigator.clipboard.writeText(text);result.textContent='คัดลอกแล้ว ส่งให้ลูกค้าเจ้าของออเดอร์นี้เท่านั้น'}
   catch{const field=add(result,'textarea',text);field.readOnly=true;field.select()}
  }catch(e){result.textContent=e.message}
 }
}

async function orderBuilder(done,repeat=null){
 if(me?.role!=='admin'||$('manualOrder'))return
 const dialog=document.createElement('dialog')
 dialog.id='manualOrder'
 dialog.setAttribute('aria-label','สร้างออเดอร์')
 const toggle=(name,choices)=>'<div class="moChoices">'+choices.map(([value,title],j)=>`<label><input type="radio" name="${name}" value="${value}" ${j?'':'checked'}>${title}</label>`).join('')+'</div>'
 const price=(name,title)=>`<label>${title} (฿)<input name="${name}" type="number" inputmode="numeric" required min="0" max="999999" value="0"></label>`
 dialog.innerHTML=`<form>
 <div class="moHead"><div><h2>สร้างออเดอร์ใหม่</h2><small>เปิดออเดอร์แทนลูกค้า (LINE / เพจ / หน้าร้าน)</small></div><button id="moClose" type="button" aria-label="ปิด">×</button></div>
 <div class="moBody">
 <fieldset class="form-card"><legend><span>1</span> ช่องทางขายและผูกแชต</legend>
 ${toggle('channel',['LINE OA','Facebook','Instagram','TikTok','เว็บไซต์','หน้าร้าน'].map(v=>[v,v]))}
 <div id="moLinePicker">
 <div class="moRow"><strong>ผูกแชต LINE</strong><button type="button" id="moRefresh">รีเฟรช</button></div>
 <input type="search" id="moQuery" aria-label="ค้นหาแชต LINE" placeholder="ค้นหาชื่อแชต ข้อความ หรือ LINE UID">
 <input type="hidden" name="parcel_line_uid">
 <div class="moRow"><small id="moCurrent">ยังไม่ผูกแชต</small><button type="button" hidden id="moClear">ยกเลิกการเลือก</button></div>
 <small id="moHint" role="status"></small><button type="button" id="moRetry" hidden>ลองใหม่</button>
 <div id="moMatches"></div></div>
 </fieldset>
 <fieldset class="form-card"><legend><span>2</span> รายละเอียดสินค้าและไซส์</legend>
 <label>รุ่นเสื้อ<select id="moModel"></select></label>
 <input name="product" required maxlength="160" placeholder="ระบุชื่อรุ่น" aria-label="ชื่อรุ่น">
 <div id="moItems"></div><button id="moAdd" type="button">＋ เพิ่มรายการไซส์</button>
 <div class="moPair"><label>ข้อความด้านบน<input name="text_top" maxlength="100"></label><label>ข้อความด้านล่าง<input name="text_bottom" maxlength="100"></label></div>
 <label>หมายเหตุงานออกแบบ<textarea name="design_note" maxlength="1000" rows="2"></textarea></label>
 <label>รูปอ้างอิง · สูงสุด 5 รูป<input type="file" name="photo" multiple accept="image/jpeg,image/png,image/webp"></label>
 <label>สลิปโอนเงิน (ถ้ามี)<input type="file" name="slip" accept="image/jpeg,image/png,image/webp"></label>
 <small>รูปละไม่เกิน 8 MB · แนบสลิปเพื่อให้แอดมินตรวจยอด</small></fieldset>
 <fieldset class="form-card"><legend><span>3</span> ลูกค้าและที่อยู่จัดส่ง</legend>
 ${toggle('has_address',[['true','กรอกที่อยู่เลย'],['false','รอลูกค้ากรอกทีหลัง']])}
 <div id="moAddress"><textarea id="moPaste" rows="2" placeholder="วางชื่อ เบอร์โทร และที่อยู่จากแชต"></textarea>
 <button type="button" id="moSplit">แยกชื่อ / เบอร์ / ที่อยู่อัตโนมัติ</button>
 <div class="moPair"><label>ชื่อผู้รับ<input required name="customer_name" maxlength="100"></label><label>เบอร์โทร<input required name="customer_phone" type="tel" pattern="0[0-9]{8,9}" maxlength="10"></label></div>
 <label>ที่อยู่จัดส่ง<textarea required name="customer_address" minlength="10" maxlength="600"></textarea></label></div>
 <p id="moWait" hidden>รอที่อยู่จากลูกค้า · ส่งลิงก์ส่วนตัวให้ลูกค้ากรอกก่อน จึงจะกดยืนยันยอดในรายการได้</p></fieldset>
 <fieldset class="form-card"><legend><span>4</span> ราคาและสถานะชำระเงิน</legend>
 ${price('unit_price','ราคาต่อตัว')}<div class="moPair">${price('shipping_fee','ค่าส่ง')}${price('discount','ส่วนลด')}</div>
 ${toggle('payment_status',[['pending','รอตรวจยอด'],['paid','ชำระแล้ว (เข้าคิว)']])}
 <div id="moSchedule" hidden><label>เริ่มคิว<input name="q_start" type="date"></label><label>ส่งแบบ<input name="q_design" type="date"></label><label>จัดส่ง<input name="q_ship" type="date"></label>
 <label><input type="checkbox" name="confirmed"> <span id="moConfirmText">ตรวจสอบเงินเข้าบัญชีร้านแล้ว</span></label></div></fieldset>
 </div><div class="moFoot"><div role="status" id="moError"></div><small id="moSum"></small><button id="moCancel" type="button">ยกเลิก</button><button id="moSave" disabled>กำลังโหลด…</button></div></form>`
 document.body.append(dialog)
 const form=dialog.querySelector('form'), f=form.elements, requestId=crypto.randomUUID()
 const money=n=>'฿'+n.toLocaleString('th-TH')
 let busy=false,ready=false,timer,seq=0
 dialog.oncancel=e=>{if(busy)e.preventDefault()}
 dialog.onclose=()=>{clearTimeout(timer);dialog.remove()}
 $('moCancel').onclick=$('moClose').onclick=()=>{if(!busy)dialog.close()}
 dialog.showModal()
 const matches=$('moMatches'),hint=$('moHint'),query=$('moQuery'),retry=$('moRetry')
 const choice=f.parcel_line_uid
 const website=()=>f.channel.value==='เว็บไซต์'
 const chatLabel=()=>website()?'แชตหน้าเว็บ':'แชต LINE'
 function pick(uid='',name=''){
  choice.value=uid
  f.confirmed.checked=false
  $('moClear').hidden=!uid
  $('moCurrent').textContent=uid?'✓ '+chatLabel()+' · '+name+' · …'+uid.slice(-6):'ยังไม่ผูกแชต'
  for(const button of matches.children){
   const active=button.value===uid
   button.setAttribute('aria-pressed',String(active))
   button.lastChild.textContent=active?'เลือกแล้ว':'เลือกผูก'
  }
 }
 $('moClear').onclick=()=>pick()
 async function search(){
  clearTimeout(timer)
  const ticket=++seq,q=query.value.trim()
  matches.replaceChildren();retry.hidden=true
  hint.textContent='กำลังโหลดรายชื่อ'+chatLabel()+'...'
  try{
   const data=await api('/web-orders/chat-candidates?channel='+(website()?'website':'line')+'&limit=20&q='+encodeURIComponent(q))
   if(ticket!==seq||!dialog.open)return
   if(!Array.isArray(data.rows))throw Error('รูปแบบข้อมูลแชตไม่ถูกต้อง')
   if(website()&&data.rows.some(r=>r.source!=='website'||!r.conversation_id))throw Error('ช่องทางแชตไม่ตรงกัน')
   hint.textContent=data.rows.length?'':website()?(q?'ไม่พบแชตหน้าเว็บที่ตรงกับคำค้น':'ยังไม่มีแชตหน้าเว็บ'):q?'ไม่พบแชตที่ตรงกับคำค้น ลองค้นหาด้วยชื่อหรือ UID':'ยังไม่พบแชตที่ไหลเข้า Webhook ให้ลูกค้าทัก LINE ร้าน หรือพิมพ์เลขออเดอร์ SJ... แล้วกดรีเฟรช'
   for(const r of data.rows){
    const id=website()?r.conversation_id:r.line_uid
    const name=website()?(r.chat_display_name||'ลูกค้าเว็บไซต์'):(r.chat_display_name||'LINE').replace(/^LINE OA · /,'')
    const button=document.createElement('button')
    button.type='button';button.value=id
    button.innerHTML='<span></span><div><b></b><small></small><small></small></div><em></em>'
    const avatar=button.firstChild
    avatar.textContent=Array.from(name.trim())[0]||'?'
    if(!website()&&r.picture_url?.startsWith('https://')){
     const img=new Image()
     img.alt='';img.referrerPolicy='no-referrer'
     img.onerror=()=>img.remove()
     avatar.append(img)
     img.src=r.picture_url
    }
    const [title,msg,uid]=button.children[1].children
    title.textContent=name;msg.textContent=r.last_message||'ยังไม่มีข้อความ';uid.textContent=website()?'ห้องเว็บ · …'+id.slice(-6):id.slice(0,12)+'…'+id.slice(-4)
    const active=id===choice.value
    button.setAttribute('aria-pressed',String(active))
    button.lastChild.textContent=active?'เลือกแล้ว':'เลือกผูก'
    button.onclick=()=>pick(id,name)
    matches.append(button)
   }
  }catch(e){
   if(dialog.open&&ticket===seq){matches.replaceChildren();hint.textContent='โหลดแชตไม่ได้ · '+e.message;retry.hidden=false}
  }
 }
 retry.onclick=$('moRefresh').onclick=search
 query.oninput=()=>{pick();seq++;matches.replaceChildren();retry.hidden=true;hint.textContent='กำลังโหลดรายชื่อ'+chatLabel()+'...';clearTimeout(timer);timer=setTimeout(search,280)}
 for(const chip of f.channel)chip.onchange=()=>{
  clearTimeout(timer);seq++;pick();query.value=''
  choice.name=website()?'conversation_id':'parcel_line_uid'
  $('moLinePicker').querySelector('strong').textContent='ผูก'+chatLabel()
  query.placeholder=website()?'ค้นหาชื่อ ข้อความ หรือรหัสห้องเว็บ':'ค้นหาชื่อแชต ข้อความ หรือ LINE UID'
  query.setAttribute('aria-label','ค้นหา'+chatLabel())
  $('moLinePicker').hidden=!website()&&chip.value!=='LINE OA'
  if(!$('moLinePicker').hidden)search()
 }
 search()
 $('moSplit').onclick=()=>{
  const raw=$('moPaste').value.trim(), phone=raw.match(/0(?:[ -]?\d){8,9}/)
  if(!phone){$('moError').textContent='ไม่พบเบอร์โทร กรุณาตรวจข้อมูล';return}
  const parts=raw.replace(phone[0],'\n').replace(/(?:ชื่อผู้รับ|ชื่อ|เบอร์โทร|โทร|ที่อยู่)\s*[:：]?/g,'').split(/\n+/).map(v=>v.trim()).filter(Boolean)
  f.customer_phone.value=phone[0].replace(/\D/g,'')
  f.customer_name.value=parts.shift()||''
  f.customer_address.value=parts.join(' ')
  f.confirmed.checked=false
  $('moError').textContent='ตรวจข้อมูลที่แยกก่อนบันทึก'
 }
 let products=[],quote=0
 const selectedModel=()=>products[$('moModel').value]
 function variants(row){
  const [kind,,size]=row.querySelectorAll('select')
  const model=selectedModel()
  kind.disabled=!!model
  if(model)kind.value=$('moModel').value==='4'?'เด็ก':'ผู้ใหญ่'
  const source=model||products[kind.value==='เด็ก'?4:0]
  if(!source)return
  const prev=size.value
  size.replaceChildren(...source.sizes.map(v=>new Option(v.size,v.size)))
  size.value=source.sizes.some(v=>v.size===prev)?prev:'S'
 }
 const items=()=>Array.from($('moItems').children,row=>{
  const [type,color,size,qty]=row.querySelectorAll('select,input')
  return {type:type.value,color:color.value,size:size.value,qty:Number(qty.value)}
 })
 function update(){
  const later=f.has_address.value==='false',paid=f.payment_status.value==='paid'
  $('moAddress').hidden=later;$('moWait').hidden=!later
  $('moAddress').querySelectorAll('input,textarea').forEach(el=>el.disabled=later)
  $('moSchedule').hidden=!paid;f.confirmed.required=paid
  const lines=items(),model=selectedModel()
  const count=lines.reduce((n,i)=>n+i.qty,0)
  const prices=lines.map(i=>model?model.sizes.find(v=>v.size===i.size).price:Number(f.unit_price.value))
  f.unit_price.readOnly=!!model
  f.unit_price.parentElement.hidden=!!model
  if(model)f.unit_price.value=prices[0]
  const subtotal=lines.reduce((sum,item,j)=>{
   const amount=prices[j]*item.qty
   $('moItems').children[j].querySelector('small').textContent=money(prices[j])+' × '+item.qty+' = '+money(amount)
   return sum+amount
  },0)
  const total=Math.max(0,subtotal+Number(f.shipping_fee.value)-Number(f.discount.value))
  quote=total
  $('moConfirmText').textContent=total?'ตรวจสอบเงินเข้าบัญชีร้านแล้ว':'ยืนยันงานฟรี / ชดเชย ไม่เรียกเก็บเงิน'
  f.payment_status[1].parentElement.lastChild.textContent=total?'ชำระแล้ว (เข้าคิว)':'งานฟรี (เข้าคิว)'
  $('moItems').querySelectorAll('button').forEach(b=>b.disabled=$('moItems').childElementCount===1)
  $('moAdd').disabled=count>=10
  $('moSum').textContent=count+' ตัว · ยอดรวมสุทธิ '+money(total)
  $('moSave').textContent='สร้างออเดอร์ · '+money(total)
  $('moError').textContent=count>10?'รวมได้ไม่เกิน 10 ตัว':ready&&!total&&!paid?'ยอดศูนย์ กรุณายืนยันงานฟรีก่อนเข้าคิว':''
  $('moSave').disabled=busy||!ready||count>10||(!total&&!paid)
 }
 function add(){
  const row=document.createElement('div')
  row.className='moItem'
  row.innerHTML='<div class="moPair"><label>ประเภท<select><option>ผู้ใหญ่</option><option>เด็ก</option></select></label><label>สี<select><option>ดำ</option><option>ขาว</option></select></label><label>ไซส์<select>'+['S','M','L','XL','2XL','3XL','4XL','XS'].map(v=>'<option>'+v+'</option>').join('')+'</select></label><label>จำนวน<input type="number" min="1" max="10" required value="1"></label></div><button type="button" aria-label="ลบรายการ">×</button>'
  const breakdown=document.createElement('small')
  breakdown.style.gridColumn='1 / -1'
  row.append(breakdown)
  row.querySelector('select').oninput=()=>variants(row)
  variants(row)
  row.querySelector('button').onclick=()=>{row.remove();f.confirmed.checked=false;update()}
  $('moItems').append(row);f.confirmed.checked=false;update()
 }
 $('moAdd').onclick=add
 form.oninput=e=>{if(e.target!==f.confirmed)f.confirmed.checked=false;update()}
 add()
 try{
  const res=await fetch(API.replace(/inbox$/,'design/data'),{cache:'no-store'})
  const {catalog,dates}=await res.json()
  if(!dialog.open)return
  products=catalog
  const models=catalog.map(p=>[p.name,p.sizes[0].price])
  models.push(['เสื้อคู่ลาย Custom'],['แก้ข้อความ / ไซส์ จากแบบเดิม'],['กำหนดเอง'])
  const model=$('moModel')
  // Shorten only the visible label. Keep the catalog name and price for submission.
  models.forEach(([name],i)=>{
   const label=name.replace(/ *\((?:1-|ไม่มีขั้นต่ำ).*$/, '').replace('เสื้อ Bootleg ออกแบบใหม่ (สกรีน 1 ด้าน)','Bootleg · สกรีน 1 ด้าน')
    .replace('เสื้อ Vintage/Bootleg สกรีน หน้า + หลัง','Vintage / Bootleg · หน้า + หลัง')
    .replace('เสื้อเด็ก รวมออกแบบ Vintage/Bootleg','เสื้อเด็ก · Vintage / Bootleg')
   model.add(new Option(label,i))
  })
  model.oninput=()=>{
   const [name,n]=models[model.value]
   f.product.hidden=name!=='กำหนดเอง'
   f.product.value=f.product.hidden?name:''
   f.unit_price.value=n??''
   Array.from($('moItems').children).forEach(variants)
  }
  model.oninput()
  if(repeat){
   const d=repeat.detail||{},address=repeat.address||{}
   const first=d.items?.[0]
   const mixed=Array.isArray(first)&&new Set(d.items.map(it=>it[3]??d.p)).size>1
   const group=mixed?-1:Array.isArray(first)?(first[3]??d.p):models.findIndex(([name])=>name===d.package)
   model.value=group>=0?group:models.length-1
   model.oninput()
   if(group<0)f.product.value=d.package||''
   if(!selectedModel())f.unit_price.value=repeat.unit_price??''
   f.text_top.value=d.top||'';f.text_bottom.value=d.bottom||''
   f.design_note.value=repeat.designNote||''
   f.customer_name.value=address.name||'';f.customer_phone.value=address.phone||''
   f.customer_address.value=address.address||''
   for(const [j,it] of (d.items||[]).entries()){
    if(j)add()
    const row=$('moItems').children[j]
    const [kind,color,size,qty]=row.querySelectorAll('select,input')
    const values=Array.isArray(it)?{type:(it[3]??d.p)===4?'เด็ก':'ผู้ใหญ่',color:['ดำ','ขาว'][it[0]],size:catalog[it[3]??d.p]?.sizes[it[1]]?.size,qty:it[2]}:it
    if(!kind.disabled)kind.value=values.type||'ผู้ใหญ่'
    variants(row)
    color.value=values.color;size.value=values.size;qty.value=values.qty
    color.required=size.required=true
   }
   const note=document.createElement('p')
   note.textContent=(mixed?'หลายรุ่น · กรุณากำหนดราคาเดียวต่อตัวหรือแยกออเดอร์ก่อนยืนยัน ':'')+'ตรวจรุ่น ไซส์ ราคา ที่อยู่ และช่องทางอีกครั้ง · กรุณาแนบรูปใหม่ ไม่มีการคัดลอกสลิปหรือแชต'
   $('moItems').before(note)
  }
  ;['q_start','q_design','q_ship'].forEach((k,i)=>f[k].value=dates[i])
  ready=true;update()
 }catch{if(dialog.open)$('moError').textContent='โหลดสินค้าไม่สำเร็จ กรุณาเปิดใหม่'}
 form.onsubmit=async e=>{
  e.preventDefault()
  if(busy||!ready||$('moSave').disabled)return
  if(f.photo.files.length>5||[...f.photo.files,...f.slip.files].some(file=>file.size>8388608)){
   $('moError').textContent='รูปอ้างอิงสูงสุด 5 รูป ไฟล์ละไม่เกิน 8 MB';return
  }
  const data=new FormData(form)
  for(const k of ['photo','slip'])if(!f[k].files.length)data.delete(k)
  data.set('items',JSON.stringify(items()));data.set('requestId',requestId)
  data.set('quoted_total',quote)
  if(selectedModel())data.set('catalog_id',$('moModel').value)
  busy=form.inert=true;$('moError').textContent='กำลังบันทึก…'
  try{
   const result=await api('/web-orders',{method:'POST',body:data})
   if(dialog.open){dialog.close();done(result)}
  }catch(e){busy=form.inert=false;if(dialog.open)$('moError').textContent=e.message}
 }
}
