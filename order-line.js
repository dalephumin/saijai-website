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
 const title=node(header,'h2',room?'ผูกออเดอร์เว็บ':'ผูกแชต LINE')
 title.id='orderLineTitle'
 const close=node(header,'button','×','olClose')
 close.setAttribute('aria-label','ปิด')
 close.onclick=()=>popup.close()
 const sub=node(popup,'p',room?room.customer_name:row.id+' · '+(row.info.address?.name||'รอที่อยู่'))
 const tabs=node(popup,'div','','olTabs')
 const body=node(popup,'div')
 const notice=node(popup,'div','','olNotice')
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
  reset();tabs.hidden=true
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
      node(button,'b',(item.chat_display_name||'LINE')+' · …'+item.line_uid.slice(-6))
      node(button,'small',item.last_message||'ยังไม่มีข้อความ')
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
  node(body,'button','ตรวจสอบ UID','olMain').onclick=()=>{
   const uid=input.value.trim()
   if(!/^U[0-9a-fA-F]{32}$/.test(uid)){notice.textContent='รูปแบบ LINE UID ไม่ถูกต้อง';return}
   accept(row.id,{line_uid:uid},uid)
  }
 }
 function invite(){
  reset()
  node(body,'p','ส่งให้เจ้าของออเดอร์ทางแชตส่วนตัวเท่านั้น ลิงก์มีอายุ 24 ชั่วโมง')
  const text=node(body,'textarea')
  text.readOnly=true;text.rows=5;text.hidden=true;text.setAttribute('aria-label','ข้อความเชิญผูก LINE')
  const copy=node(body,'button','คัดลอกข้อความพร้อมลิงก์','olMain')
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
  for(const [label,show] of [['เลือกจากแชต LINE',search],['กรอก LINE UID',direct],['ให้ลูกค้าผูกเอง',invite]]){
   if(row.chat_linked&&show===invite)continue
   const button=node(tabs,'button',label)
   button.onclick=()=>{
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
  title.textContent='ผูก LINE แล้ว'
  node(body,'strong',(row.chat_display_name||'LINE')+' · '+row.parcel_line_uid,'olPreview')
  const open=node(body,'button','เปิดห้องแชต','olMain')
  if(!row.conversation_id){open.disabled=true;node(body,'small','ยังไม่พบห้องสนทนาในกล่องข้อความ')}
  open.onclick=()=>run(async()=>{
   const chat=await api(path(row.id)+'/chat')
   if(chat.id!==row.conversation_id||sending)throw Error('กรุณาโหลดรายการใหม่')
   popup.close();document.getElementById('webOrders')?.close()
   await openRoom(chat)
  })
  if(!row.info.cancelled&&row.stage!=='ยกเลิก')node(body,'button','เปลี่ยนแชต').onclick=()=>{title.textContent='เปลี่ยนแชต LINE';choose()}
  node(body,'button','ยกเลิกการผูก','olRemove').onclick=()=>accept(row.id,null,row.chat_display_name||row.parcel_line_uid)
  notice.textContent=''
 }
 popup.showModal()
 start()
}
