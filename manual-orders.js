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
 add(box,'p','สินค้า ฿'+i.subtotal+' · ส่วนลด ฿'+i.discount+' · ส่ง ฿'+i.shipping+(i.linkedLine?' · ผูก LINE แล้ว':''))
 if(i.slipError&&!i.verified)add(box,'p','ตรวจสลิปไม่ผ่าน · '+i.slipError).className='pending'
 else if(!i.verified)add(box,'p',i.slip?'รับสลิปแล้ว · รอตรวจยอด':'รอชำระเงิน')
 const panel=add(box,'div','')
 panel.className='two'
 const view=add(panel,'button',i.verified?'เปิดหน้าติดตาม':i.slip?'ตรวจสถานะ':'เปิด QR ชำระเงิน')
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
