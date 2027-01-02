// UI for admin-only production tools. Render all order content as text.
const ShopOps=(()=>{
 const node=(p,t,value='',cls='')=>{
  const el=document.createElement(t)
  el.className=cls;el.textContent=value;p.append(el);return el
 }
 function button(p,title,run,cls=''){
  const b=node(p,'button',title,cls)
  b.type='button';b.onclick=run;return b
 }
 function field(p,title,name,value='',type='text'){
  const label=node(p,'label',title)
  const el=node(label,type==='textarea'?'textarea':'input')
  if(type!=='textarea')el.type=type
  el.name=name
  if(type==='checkbox')el.checked=!!value
  else if(type==='file')el.accept='image/jpeg,image/png,image/webp'
  else el.defaultValue=value??''
  if(type==='number')el.min='0'
  return el
 }
 function sheet(title){
  const dialog=node(document.body,'dialog','','soSheet')
  dialog.setAttribute('aria-label',title)
  const head=node(dialog,'header')
  node(head,'h2',title)
  button(head,'×',()=>dialog.close()).setAttribute('aria-label','ปิด')
  const body=node(dialog,'main')
  dialog.onclose=()=>dialog.remove()
  document.getElementById('webOrders')?.addEventListener('close',()=>dialog.close(),{once:true})
  dialog.showModal()
  return {dialog,body}
 }
 const money=v=>'฿'+Number(v||0).toLocaleString('th-TH')
 const send=(row,action,data=new FormData())=>{
  data.set('action',action);data.set('version',row.info.workVersion||0)
  return api('/web-orders/'+row.id+'/operations',{method:'POST',body:data})
 }
 const stageLabel=i=>({approved:'อนุมัติแบบแล้ว',changes:'ขอแก้ไขแบบ',waiting:'รอลูกค้าอนุมัติ'})[i.proofState]
 function status(row){
  const i=row.info
  if(i.cancelled||row.stage==='ยกเลิก')return 'ยกเลิก'
  if(!i.verified)return i.slip?'รอตรวจยอด':'รอชำระเงิน'
  if(!i.address)return 'รอที่อยู่'
  if(i.readyToShip)return 'รอจัดส่ง'
  return row.stage==='ส่งแบบแล้ว'&&stageLabel(i)||row.stage||'รอออกแบบ'
 }
 function receipt(row){
  return row.receipt_sent?'ส่งใบยืนยันแล้ว':!row.chat_linked?'ยังไม่ผูก LINE':row.info.receiptFailed?'ส่งใบยืนยันไม่สำเร็จ':'รอส่งใบยืนยัน'
 }
 async function download(row,name){
  const session=token
  const r=await fetch(API+'/web-orders/'+row.id+'/'+name,{headers:{Authorization:'Bearer '+session},cache:'no-store'})
  if(!r.ok||session!==token)throw Error('โหลดไฟล์ไม่สำเร็จ')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(await r.blob());link.download=row.id+'-'+name+(name.endsWith('.zip')?'':'.jpg')
  link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 }
 function tools(row,refresh,created){
  const {body,dialog}=sheet('จัดการงาน · '+row.id)
  const i=row.info,d=i.detail||{},a=i.address||{},paid=i.verified
  const shipped=['จัดส่งแล้ว','อยู่ระหว่างจัดส่ง','นำจ่าย','จัดส่งสำเร็จ'].includes(row.stage)
  const proofs=i.proofs||[]
  const msg=node(body,'p','','soNotice')
  msg.setAttribute('role','status')
  function warn(e){msg.textContent=e.message;body.scrollTop=0}
  function link(url,label){
   const text='ตรวจแบบเสื้อ '+row.id+' ภายใน 7 วัน\n'+url
   msg.replaceChildren();node(msg,'b',label)
   const input=node(msg,'textarea');input.value=text;input.readOnly=true
   button(msg,'คัดลอกลิงก์ตรวจแบบ',async()=>{
    try{await navigator.clipboard.writeText(text);input.select()}catch{input.select()}
   })
   body.scrollTop=0
  }
  function block(title,open=false){
   const panel=node(body,'details');panel.open=open;node(panel,'summary',title)
   return node(panel,'section')
  }
  function form(p,action,title,prepare){
   const f=node(p,'form')
   const submit=node(p,'button',title,'soPrimary')
   submit.type='button';submit.onclick=()=>f.requestSubmit()
   f.onsubmit=async e=>{
    e.preventDefault()
    if(submit.disabled)return
    submit.disabled=true
    try{
     const data=new FormData(f)
     if(prepare)prepare(data)
     const result=await send(row,action,data)
     if(!dialog.open)return
     if(result.url){
      link(result.url,result.sent?'ส่งลิงก์ทาง LINE แล้ว':'คัดลอกลิงก์ส่งให้เจ้าของออเดอร์เท่านั้น')
      for(const b of body.querySelectorAll('button.soPrimary'))b.disabled=true
     }else dialog.close()
     refresh(result.sent===false?'บันทึกแล้ว แต่ส่ง LINE ไม่สำเร็จ':'บันทึกแล้ว')
    }catch(e){submit.disabled=false;warn(e)}
   }
   return f
  }
  const info=node(body,'article')
  node(info,'b',status(row)+' · '+money(i.total))
  node(info,'p',(i.lines||[]).join(' / '))
  if(paid&&i.address)node(info,'small',receipt(row))
  const team=block('คิวงานและผู้รับผิดชอบ',true)
  const assignment=form(team,'assign','บันทึกคิวงาน')
  field(assignment,'ผู้รับผิดชอบ','owner',i.owner).maxLength=80
  field(assignment,' ปักหมุดงานเร่ง','urgent',i.urgent,'checkbox')
  if(row.stage==='กำลังผลิต'&&!i.readyToShip)form(team,'ready','ผลิตเสร็จ · รอจัดส่ง')
  if(paid&&i.address){
   const proof=block('ส่งแบบและประวัติอนุมัติ',!!proofs.length)
   for(const v of [...proofs].reverse()){
    const log=node(proof,'article')
    const decision=({approved:'อนุมัติ',changes:'ขอแก้ไข'})[v.decision]||(v.version===proofs.length?'รอลูกค้า':'แทนที่แล้ว')
    node(log,'b','แบบ '+v.version+' · '+decision)
    node(log,'p',v.by+' · '+new Date(v.at).toLocaleString('th-TH'))
    if(v.answered)node(log,'p',new Date(v.answered).toLocaleString('th-TH')+' '+v.note)
    for(const side of v.back?['front','back']:['front'])button(log,side==='front'?'โหลดด้านหน้า':'โหลดด้านหลัง',()=>download(row,'proof-'+v.version+'-'+side).catch(warn))
   }
   if(i.proofState==='waiting')button(proof,'ขอลิงก์ตรวจแบบใหม่',()=>send(row,'review-link').then(r=>link(r.url,'ส่งให้เจ้าของออเดอร์เท่านั้น')).catch(warn))
   if(!shipped&&row.stage!=='กำลังผลิต'){
    const upload=form(proof,'proof','บันทึกและส่งแบบใหม่')
    node(upload,'p','เมื่อผูก LINE ระบบจะส่งลิงก์ให้ลูกค้า แบบก่อนหน้าจะอนุมัติไม่ได้')
    field(upload,'ด้านหน้า','front','','file').required=true
    field(upload,'ด้านหลัง (ถ้ามี)','back','','file')
   }
   if(row.chat_linked){
    const resend=form(team,'receipt','ส่งใบยืนยันทาง LINE')
    field(resend,' ยืนยันส่งไปยัง '+(row.chat_display_name||'LINE ที่ผูกอยู่'),'confirm',false,'checkbox').required=true
   }
  }
  const edit=block('ที่อยู่และรายการสินค้า')
  if(!shipped){
   let variants=[]
   const f=form(edit,'edit','บันทึกการแก้ไข',data=>{
    if(variants.some(([color,size])=>color.value!==color.defaultValue||size.value!==size.defaultValue))data.set('items',JSON.stringify(variants.map(([color,size])=>({color:color.value,size:size.value}))))
   })
   field(f,'ชื่อผู้รับ','customer_name',a.name)
   field(f,'เบอร์โทร','customer_phone',a.phone,'tel')
   field(f,'ที่อยู่','customer_address',a.address,'textarea')
   if(!proofs.length&&row.stage!=='กำลังผลิต'&&d.items?.length){
    node(f,'p','เปลี่ยนสีหรือไซส์ราคาเท่ากันก่อนส่งแบบ')
    for(const [j,item] of d.items.entries()){
     const parts=i.lines[j].split(' × ')[0].split(' ')
     const pair=node(f,'div','','soGrid')
     variants.push([field(pair,'สี · '+(j+1),'color',item.color||parts.at(-2)),field(pair,'ไซส์','size',item.size||parts.at(-1))])
    }
   }
  }
  button(edit,'สร้างออเดอร์ซ้ำจากรายการนี้',()=>{dialog.close();orderBuilder(created,i)})
  const costs=block('ต้นทุนและคืนเงิน')
  field(form(costs,'cost','บันทึกต้นทุน'),'ต้นทุนรวม (บาท)','cost',i.cost,'number').required=true
  for(const x of i.refunds||[])button(costs,money(x.amount)+' · '+x.reason+' · หลักฐาน',()=>download(row,x.file).catch(warn))
  if(paid&&i.total>(i.refunded||0)){
   const refund=form(costs,'refund','บันทึกการคืนเงิน')
   node(refund,'p','บันทึกหลังโอนคืนแล้วเท่านั้น ปุ่มนี้ไม่โอนเงิน')
   field(refund,'ยอดคืน','amount','','number').required=true
   field(refund,'เลขอ้างอิง','reference').required=true
   field(refund,'เหตุผล','reason').required=true
   field(refund,'หลักฐาน','evidence','','file').required=true
  }
  const docs=block('พิมพ์และดาวน์โหลด')
  button(docs,'โหลดไฟล์งาน ZIP',()=>download(row,'work.zip').catch(warn))
  function print(lines){
   const win=window.open('','_blank')
   if(!win)return warn(Error('โปรดอนุญาตหน้าต่างใหม่'))
   win.opener=null;win.document.title=row.id
   win.document.body.style.cssText='font:18px/1.65 sans-serif;white-space:pre-wrap;overflow-wrap:anywhere'
   win.document.body.textContent=lines.join('\n');win.print()
  }
  button(docs,'พิมพ์ใบงาน',()=>print(['SAIJAI · '+row.id,status(row),i.owner,d.package,...i.lines,d.top,d.bottom,i.designNote,'เริ่ม / ส่งแบบ / ส่งของ',...(row.schedule||i.dates||[]),'แบบล่าสุด '+proofs.length,proofs.at(-1)?.note]))
  if(a.name)button(docs,'พิมพ์ใบปะหน้า',()=>print(['ผู้รับ',a.name,a.phone,a.address,row.id,i.carrier,row.tracking]))
 }
 const tasks={'':'ทุกงาน',urgent:'งานเร่ง',attention:'ต้องตรวจสอบ',late_design:'เลยกำหนดส่งแบบ',late_ship:'เลยกำหนดจัดส่ง',today:'ต้องจัดส่งวันนี้',receipt:'ยังไม่ส่งใบยืนยัน',waiting:'รอลูกค้าอนุมัติ',changes:'ขอแก้ไขแบบ',approved:'อนุมัติแล้ว',ready:'รอจัดส่ง'}
 const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Bangkok'}).format(new Date())
 function dates(p,values){
  const bar=node(p,'div','', 'soRanges')
  const pair=node(p,'div','','soGrid')
  const from=field(pair,'ตั้งแต่','from',values.from,'date'),to=field(pair,'ถึงวันที่','to',values.to,'date')
  for(const [title,days] of [['วันนี้',0],['เมื่อวาน',1],['7 วัน',6],['เดือนนี้',-1],['ทั้งหมด',-2]]){
   button(bar,title,()=>{
    const t=today(),d=new Date(t)
    d.setUTCDate(d.getUTCDate()-days)
    from.value=days===-2?'':days===-1?t.slice(0,8)+'01':d.toISOString().slice(0,10)
    to.value=days===1?from.value:days===-2?'':t
   })
  }
  return ()=>({from:from.value,to:to.value})
 }
 function filter(values,done){
  const {body,dialog}=sheet('กรองออเดอร์')
  const read=dates(body,values)
  const select=node(body,'select')
  select.setAttribute('aria-label','ประเภทงาน')
  for(const [key,label] of Object.entries(tasks))select.add(new Option(label,key))
  select.value=values.task||''
  button(body,'ใช้ตัวกรอง',()=>{dialog.close();done({...read(),task:select.value})},'soPrimary')
  button(body,'ล้างตัวกรอง',()=>{dialog.close();done({})})
 }
 function overview(){
  const {body,dialog}=sheet('ภาพรวมร้าน')
  const read=dates(body,{from:today().slice(0,8)+'01',to:today()})
  const refresh=button(body,'ดูรายงาน',load,'soPrimary')
  const report=node(body,'div')
  async function load(){
   refresh.disabled=true;report.textContent='กำลังโหลด…'
   const range=read()
   if(!range.from&&!range.to){range.from='2000-01-01';range.to=today()}
   try{
    const r=await api('/web-orders/operations?'+new URLSearchParams(range))
    if(!dialog.open)return
    report.replaceChildren()
    const s=r.stats,h=r.health
    node(report,'p',r.start+' – '+r.end+' · ตามวันที่สร้างออเดอร์ ไม่รวมยกเลิก')
    const grid=node(report,'div','','soGrid')
    for(const [label,key,cash] of [['ยอดสุทธิ','net',1],['ชำระแล้ว','paid'],['ออเดอร์','orders'],['จำนวนเสื้อ','pieces'],['ส่วนลด','discount',1],['คืนเงิน','refund',1],['ลูกค้าใหม่','new'],['เคยสั่งก่อนช่วงนี้','returning'],['ต้นทุนที่บันทึก','cost',1],['กำไรเฉพาะงานมีต้นทุน','profit',1]]){
     const tile=node(grid,'article');node(tile,'small',label);node(tile,'strong',cash?money(s[key]):s[key]||'0')
    }
    node(report,'small','ระบุลูกค้าด้วยเบอร์โทร · มีต้นทุน '+(s.costed||0)+' จาก '+(s.paid||0)+' งาน')
    const titles={day:'ยอดรายวัน',month:'ยอดรายเดือน',year:'ยอดรายปี',channel:'รายได้แยกช่องทาง',product:'รุ่นเสื้อ · ตัว',size:'ไซส์ · ตัว',color:'สี · ตัว',production:'กำหนดส่ง · ตัว',owner:'ผู้รับผิดชอบ · งาน',stage:'สถานะออเดอร์'}
    for(const key of Object.keys(titles)){
     if(key==='production')node(report,'h3','คิวปัจจุบัน · ทุกช่วงเวลา')
     const sec=node(report,'details')
     sec.open=['stage','channel','production'].includes(key)
     node(sec,'summary',titles[key])
     const pairs=Object.entries(r.groups[key])
     if(!pairs.length)node(sec,'p','ยังไม่มีรายการ')
     pairs.sort((a,b)=>['day','month','year','production'].includes(key)?a[0].localeCompare(b[0]):b[1]-a[1])
     for(const [name,value] of pairs){
      const line=node(sec,'div','','soLine')
      node(line,'span',name);node(line,'b',['day','month','year','channel'].includes(key)?money(value):value)
     }
    }
    const health=node(report,'article')
    node(health,'h3','สถานะระบบ')
    node(health,'p','API และฐานข้อมูลตอบกลับ · เวลาล่าสุดของ worker '+(r.heartbeat?new Date(r.heartbeat).toLocaleString('th-TH'):'ยังไม่พบในโปรเซสนี้'))
    node(health,'p','ความเคลื่อนไหวแชต LINE ล่าสุด '+(r.lineActivity?new Date(r.lineActivity).toLocaleString('th-TH'):'–'))
    for(const name of ['LINE','17TRACK']){
     const at=r.webhooks?.[name]
     node(health,'p','Webhook '+name+' · '+(at?new Date(at).toLocaleString('th-TH'):'ยังไม่พบในโปรเซสนี้'))
    }
    for(const [name,v] of Object.entries(r.configured))node(health,'p',name+' · '+(v?'ตั้งค่าแล้ว':'ตั้งค่าไม่ครบ'))
    node(health,'small','การตั้งค่าครบไม่ได้ยืนยันว่าผู้ให้บริการออนไลน์')
    node(health,'p','เตือน LINE เพิ่มเติม · '+(r.reminders?'เปิด':'ปิด')+' · ปิดรายประเภท '+(r.muted.join(', ')||'–'))
    for(const [key,title] of Object.entries({slips:'ตรวจสลิปไม่สำเร็จ',receipts:'ใบยืนยันค้าง',late:'งานเลยกำหนด',retry:'รอส่งแจ้งเตือนซ้ำ',failed:'ส่งแจ้งเตือนไม่สำเร็จ'}))node(health,'p',title+' · '+(h[key]||0))
    if(r.lastError)node(health,'p',r.lastError.join(' · '))
   }catch(e){report.textContent=e.message}
   finally{refresh.disabled=false}
  }
  load()
 }
 return {tools,filter,overview,status,receipt}
})()
