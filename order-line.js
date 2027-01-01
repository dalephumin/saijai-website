// Authenticated Admin Inbox only. User-supplied names and snippets stay in text nodes.
function orderLineDialog({row,room,done}){
 if(me?.role!=='admin'||document.getElementById('orderLine'))return
 const popup=document.createElement('dialog')
 popup.id='orderLine'
 popup.setAttribute('aria-labelledby','orderLineTitle')
 document.body.append(popup)
 const node=(parent,tag,text='',cls='')=>{
  const el=document.createElement(tag)
  if(tag==='button')el.type='button'
  el.textContent=text;el.className=cls;parent.append(el)
  return el
 }
 const header=node(popup,'div','','olHeader')
 const title=node(header,'h2',room?'ผูกออเดอร์เว็บ':(row.chat_linked?'จัดการแชตที่ผูก':'ผูกแชต LINE')+' · '+row.id)
 title.id='orderLineTitle'
 const close=node(header,'button','×','olClose')
 close.setAttribute('aria-label','ปิด')
 close.onclick=()=>popup.close()
 const sub=node(popup,'p',room?room.customer_name:(row.info.address?.name||'รอที่อยู่')+' · ฿'+Number(row.info.total).toLocaleString('th-TH'))
 const tabs=node(popup,'div','','olTabs')
 const content=node(popup,'div','','olContent')
 const current=node(content,'div')
 const body=node(content,'div')
 const notice=node(content,'div','','olNotice')
 notice.setAttribute('role','status')
 let serial=0,timer,busy=false
 const reset=()=>{
  clearTimeout(timer);serial++
  body.replaceChildren();notice.textContent=''
 }
 popup.onclose=()=>{reset();popup.remove()}
 popup.oncancel=e=>{if(busy)e.preventDefault()}
 const run=async fn=>{
  if(busy)return
  busy=true;popup.inert=true;notice.textContent='กำลังดำเนินการ…'
  try{await fn()}catch(e){notice.textContent=e.message}
  finally{busy=false;popup.inert=false}
 }
 const path=oid=>'/web-orders/'+encodeURIComponent(oid)
 function accept(oid,data,label){
  const replacing=!!row?.chat_linked,unlink=!data
  reset();tabs.hidden=true;current.hidden=true
  node(body,'p',unlink?'หยุดส่งการแจ้งเตือนของออเดอร์นี้ไปยังแชตเดิม':replacing?'เปลี่ยนผู้รับการแจ้งเตือนจาก '+(row.chat_display_name||row.parcel_line_uid):'ตรวจสอบออเดอร์และผู้รับก่อนผูก')
  node(body,'strong',oid+' · '+label,'olPreview')
  const actions=node(body,'div','','olActions')
  node(actions,'button','กลับ').onclick=start
  node(actions,'button',unlink?'ยืนยันยกเลิกการผูก':replacing?'ยืนยันเปลี่ยนแชต':'ยืนยันผูกแชต',unlink?'olDanger':'olMain').onclick=()=>run(async()=>{
   if(room&&selected!==room.id)throw Error('ห้องแชตเปลี่ยนแล้ว กรุณาเปิดใหม่')
   await api(path(oid)+(unlink?'/unlink-chat':'/link-chat'),{method:'POST',body:JSON.stringify({
    ...data,source:room?'chat_panel':'manual_admin',force:replacing&&!unlink,expected_uid:row?.parcel_line_uid||null
   })})
   if(room){
    reset()
    node(body,'strong','ผูก '+oid+' กับแชตนี้แล้ว','olPreview')
    node(body,'button','เสร็จสิ้น','olMain').onclick=()=>popup.close()
   }else{
    popup.close()
    done(unlink?'ยกเลิกการผูกแล้ว':'ผูก LINE แล้ว')
   }
  })
 }
 function search(){
  reset()
  const input=node(body,'input')
  input.type='search';input.maxLength=80
  input.placeholder=room?'ค้นหาเลขออเดอร์ ชื่อ หรือเบอร์โทร':'ค้นหาชื่อ ข้อความล่าสุด หรือ LINE UID'
  input.setAttribute('aria-label',input.placeholder)
  const list=node(body,'div','','olList')
  async function load(offset=0){
   const id=++serial
   const q=encodeURIComponent(input.value.trim())
   notice.textContent='กำลังค้นหา…'
   try{
    const data=await api(room?'/web-orders?chat_linked=false&offset='+offset+'&q='+q:'/web-orders/chat-candidates?limit=20&q='+q)
    if(id!==serial||!popup.open)return
    list.replaceChildren()
    notice.textContent=data.rows.length?'':room?'ไม่พบออเดอร์ที่ยังไม่ผูก':'ไม่พบแชต LINE'
    for(const item of data.rows){
     const button=node(list,'button','','olResult')
     if(room){
      const customer=item.info.address?.name||'รอที่อยู่'
      node(button,'b',item.id+' · '+customer)
      node(button,'small','฿'+Number(item.info.total).toLocaleString()+' · '+(item.info.created||'').slice(0,10))
      button.onclick=()=>accept(item.id,{conversation_id:room.id},customer+' → '+room.customer_name)
     }else{
      const name=item.chat_display_name||'LINE'
      const initials=name.match(/\b[A-Z]/g)?.slice(0,2).join('')||name.slice(0,2)
      const active=item.line_uid===row.parcel_line_uid
      button.disabled=active
      node(button,'span',initials,'olAvatar')
      const info=node(button,'span','','olInfo')
      node(info,'b',name)
      node(info,'small',item.last_message||'ยังไม่มีข้อความ')
      node(info,'code',item.line_uid.slice(0,12)+'…')
      node(button,'span',active?'ผูกอยู่แล้ว':'เลือกผูก','olPick')
      button.onclick=()=>accept(row.id,{conversation_id:item.conversation_id},(item.chat_display_name||'LINE')+' · '+item.line_uid)
     }
    }
    if(room){
     const nav=node(list,'div','','olActions')
     if(offset)node(nav,'button','ก่อนหน้า').onclick=()=>load(offset-50)
     if(offset+50<data.unlinked_count)node(nav,'button','ถัดไป').onclick=()=>load(offset+50)
    }
   }catch(e){if(id===serial)notice.textContent=e.message}
  }
  input.oninput=()=>{serial++;clearTimeout(timer);list.replaceChildren();timer=setTimeout(load,280)}
  load()
 }
 function direct(){
  reset()
  const input=node(body,'input')
  input.placeholder='U ตามด้วย 0–9 หรือ a–f จำนวน 32 ตัว'
  input.setAttribute('aria-label','LINE UID')
  input.autocomplete='off';input.spellcheck=false;input.autocapitalize='none'
  node(body,'p','ใช้ UID ของบัญชีลูกค้าใน LINE OA ของร้านเท่านั้น')
  node(body,'button','บันทึกและผูกแชต','olMain').onclick=()=>{
   const uid=input.value.trim()
   if(!/^U[0-9a-fA-F]{32}$/.test(uid)){notice.textContent='รูปแบบ LINE UID ไม่ถูกต้อง';return}
   accept(row.id,{line_uid:uid},uid)
  }
 }
 function invite(){
  reset()
  if(row.chat_linked){
   node(body,'p','ออเดอร์นี้ผูก LINE แล้ว หากต้องการให้ลูกค้าผูกบัญชีใหม่ กรุณายกเลิกการผูกเดิมก่อน')
   return
  }
  node(body,'p','ส่งให้เจ้าของออเดอร์ทางแชตส่วนตัวเท่านั้น ลิงก์มีอายุ 24 ชั่วโมง')
  const text=node(body,'textarea')
  text.readOnly=true;text.rows=5;text.hidden=true;text.setAttribute('aria-label','ข้อความเชิญผูก LINE')
  const copy=node(body,'button','คัดลอกข้อความส่งลูกค้า','olMain')
  copy.onclick=()=>run(async()=>{
   const data=await api(path(row.id)+'/link-invite',{method:'POST',body:'{}'})
   text.value='SAIJAI T-Shirt • '+row.id+'\nเปิดลิงก์แล้วกด “ผูกแจ้งเตือน LINE” และส่งข้อความที่เตรียมไว้ภายใน 10 นาทีค่ะ\n'+data.url+'\nลิงก์ส่วนตัวมีอายุ 24 ชั่วโมง กรุณาอย่าส่งต่อ'
   text.hidden=false
   try{await navigator.clipboard.writeText(text.value);notice.textContent='คัดลอกแล้ว'}
   catch{notice.textContent='กดค้างที่ข้อความเพื่อคัดลอก';setTimeout(()=>text.select(),0)}
  })
 }
 function choose(){
  reset();tabs.hidden=false;tabs.replaceChildren()
  for(const [label,show] of [['1. เลือกแชต',search],['2. กรอก UID',direct],['3. ลูกค้าผูกเอง',invite]]){

   const button=node(tabs,'button',label)
   button.onclick=()=>{
    content.scrollTop=0
    for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===button))
    show()
   }
  }
  tabs.firstChild.click()
 }
 function start(){
  reset();tabs.hidden=true
  if(room)return search()
  if(!row.chat_linked)return choose()
  current.hidden=false;current.replaceChildren()
  const card=node(current,'div','','olCurrent')
  const info=node(card,'div')
  node(info,'b','ผูกอยู่กับ: '+(row.chat_display_name||row.parcel_line_uid))
  const sources={manual_admin:'แอดมินเลือกแชต',chat_panel:'จากห้องแชต',tracking_claim:'ลูกค้าผูกผ่านลิงก์',line_keyword:'เลขออเดอร์ใน LINE',line_login:'เข้าสู่ระบบ LINE'}
  node(info,'small','วิธีผูก: '+(sources[row.info.chatLinkSource]||'ไม่ระบุ'))
  const open=node(card,'button','เปิดแชต')
  if(!row.conversation_id){open.disabled=true;node(info,'small','ยังไม่พบห้องสนทนา')}
  open.onclick=()=>run(async()=>{
   const chat=await api(path(row.id)+'/chat')
   if(chat.id!==row.conversation_id||sending)throw Error('กรุณาโหลดรายการใหม่')
   popup.close();document.getElementById('webOrders')?.close()
   await openRoom(chat)
  })
  node(current,'button','ยกเลิกการผูกแชตนี้','olRemove').onclick=()=>accept(row.id,null,row.chat_display_name||row.parcel_line_uid)
  if(!row.info.cancelled&&row.stage!=='ยกเลิก')choose()
 }
 popup.showModal()
 start()
}
