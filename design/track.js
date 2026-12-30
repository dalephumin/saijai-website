const el=id=>document.getElementById(id)
const api='https://saijai-t-shirt-bot-production.up.railway.app/api/design/order'
const [id,expiry,signature]=location.hash.slice(1).split('.')
const shared=!!expiry
const saved=shared?{id,token:expiry+'.'+signature}:JSON.parse(localStorage.getItem('sj:'+id)||'null')
const carriers={'SPX Express':'https://spx.co.th/','Flash Express':'https://www.flashexpress.co.th/','ไปรษณีย์ไทย':'https://track.thailandpost.co.th/','J&T Express':'https://www.jtexpress.co.th/','KEX':'https://th.kex-express.com/'}
let previous='',busy=false
const stamp=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})
const dayFormat=new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'short',year:'2-digit',timeZone:'Asia/Bangkok'})
const timeFormat=new Intl.DateTimeFormat('th-TH',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Bangkok'})
function showToast(text,error=false){
 el('message').textContent=text
 el('toast').classList.toggle('error',error)
 el('toast').hidden=false
}
el('dismiss').onclick=()=>{el('toast').hidden=true}

const translations=[
 [/\b(?:delivered successful(?:ly)?|successfully delivered|delivery successful)\b/gi,'จัดส่งสำเร็จแล้ว'],
 [/\bout for delivery\b/gi,'พัสดุอยู่ระหว่างการนำจ่าย'],
 [/\barrived at (?:the )?destination station\b/gi,'พัสดุถึงสาขาปลายทางแล้ว'],
 [/\barrived at (?:the )?(?:hub\s*\/\s*transit station|hub|transit station|sorting cent(?:er|re))\b/gi,'พัสดุถึงศูนย์คัดแยกสินค้า'],
 [/\b(?:shipment|parcel|package) picked up\b/gi,'ขนส่งเข้ารับพัสดุแล้ว'],
 [/\b(?:departed from|left) (?:the )?(?:hub|transit station|sorting cent(?:er|re))\b/gi,'พัสดุออกจากศูนย์คัดแยกสินค้าแล้ว'],
 [/\b(?:delivery failed|unsuccessful delivery|delivery attempt failed)\b/gi,'นำจ่ายไม่สำเร็จ'],
 [/\bin transit\b/gi,'พัสดุอยู่ระหว่างการขนส่ง'],
 [/\bshipment information received\b/gi,'ขนส่งได้รับข้อมูลพัสดุแล้ว'],
 [/^delivered[.!]?$/i,'จัดส่งสำเร็จแล้ว']
]
const places={
 bangkok:'กรุงเทพฯ',samutprakan:'สมุทรปราการ',nonthaburi:'นนทบุรี',pathumthani:'ปทุมธานี',
 samutsakhon:'สมุทรสาคร',nakhonpathom:'นครปฐม',chonburi:'ชลบุรี',rayong:'ระยอง',
 chiangmai:'เชียงใหม่',chiangrai:'เชียงราย',phuket:'ภูเก็ต',khonkaen:'ขอนแก่น',
 nakhonratchasima:'นครราชสีมา',udonthani:'อุดรธานี',ubonratchathani:'อุบลราชธานี',
 songkhla:'สงขลา',hatyai:'หาดใหญ่',suratthani:'สุราษฎร์ธานี',ayutthaya:'อยุธยา',
 phranakhonsiayutthaya:'พระนครศรีอยุธยา',chachoengsao:'ฉะเชิงเทรา',thailand:'ประเทศไทย'
}
const placeNames=/\b(?:bangkok|samut[ -]?(?:prakan|sakhon)|nonthaburi|pathum[ -]?thani|nakhon[ -]?(?:pathom|ratchasima)|chon[ -]?buri|rayong|chiang[ -]?(?:mai|rai)|phuket|khon[ -]?kaen|udon[ -]?thani|ubon[ -]?ratchathani|songkhla|hat[ -]?yai|surat[ -]?thani|(?:phra[ -]?nakhon[ -]?si[ -]?)?ayutthaya|chachoengsao|thailand)\b/gi
function localize(value){
 let text=(value||'').trim()
 for(const [pattern,thai] of translations)text=text.replace(pattern,thai)
 return text.replace(placeNames,name=>places[name.toLowerCase().replace(/[ -]/g,'')]||name)
}

let latestOrder=null
el('translate').onclick=()=>{
 const enabled=el('translate').getAttribute('aria-pressed')!=='true'
 el('translate').setAttribute('aria-pressed',enabled)
 el('translate').textContent=enabled?'แปลไทย: เปิด':'แปลไทย: ปิด'
 if(latestOrder)renderHistory(latestOrder)
}
function scanDate(stamp){
 return new Date(/[zZ]$|[+-]\d{2}:?\d{2}$/.test(stamp)?stamp:stamp+'+07:00')
}
function deliveryLabel(o){
 const delivered=(o.parcelEvents||o.events||[]).find(event=>/^(?:delivered(?: successful(?:ly)?)?|successfully delivered|delivery successful|จัดส่งสำเร็จ(?:แล้ว)?|นำจ่ายสำเร็จ)[.!]?$/i.test(event.desc?.trim()))
 const recorded=[...(o.history||[])].reverse().find(h=>h.stage==='จัดส่งสำเร็จ')
 const date=scanDate(delivered?.time||recorded?.at)
 if(!Number.isFinite(date.getTime()))return ''
 return (delivered?'จัดส่งเมื่อ ':'บันทึกสถานะเมื่อ ')+dayFormat.format(date)+' เวลา '+timeFormat.format(date)+' น.'
}
function renderHistory(o){
 latestOrder=o
 const translate=el('translate').getAttribute('aria-pressed')==='true'?localize:value=>value
 const history=el('history')
 history.replaceChildren()
 const events=o.parcelEvents||o.events||[]
 el('translate').hidden=!events.length
 el('sortNote').hidden=!events.length
 if(!events.length){
  el('historyTitle').textContent='ประวัติออเดอร์'
  for(const h of [...(o.history||[])].reverse()){const p=document.createElement('p');p.textContent=h.stage+' · '+stamp(h.at)+(h.source==='17TRACK'?' · 17TRACK':'');el('history').append(p)}
  const paid=document.createElement('p');paid.textContent='ยืนยันการชำระเงินแล้ว';el('history').append(paid)
  return
 }
 el('historyTitle').textContent='เส้นทางพัสดุ'
 const timeline=document.createElement('ol')
 timeline.setAttribute('aria-label','ประวัติการจัดส่ง เรียงจากล่าสุด')
 for(const event of events){
  const row=document.createElement('li')
  const when=document.createElement('time')
  const detail=document.createElement('div')
  const stamp=event.time
  // Local Thai scans sometimes arrive without an explicit offset.
  const date=scanDate(stamp)
  if(Number.isFinite(date.getTime())){
   when.dateTime=date.toISOString()
   const clock=document.createElement('span')
   clock.textContent=timeFormat.format(date)+' น.'
   when.append(dayFormat.format(date),clock)
  }else when.textContent='—'
  const desc=translate(event.desc),branchName=translate(event.location)
  detail.textContent=desc||branchName
  if(branchName&&desc&&!desc.includes(branchName)){
   const branch=document.createElement('small')
   branch.textContent=branchName
   detail.append(branch)
  }
  row.append(when,detail)
  timeline.append(row)
 }
 history.append(timeline)
}
async function read(action,extra={}){
 const data=new FormData()
 for(const [k,v] of Object.entries({...saved,action,...extra}))data.set(k,v)
 const r=await fetch(api,{method:'POST',headers:{'X-Shop':'saijai'},body:data,signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error(String(r.status))
 return r.json()
}
async function update(){
 if(busy)return
 if(!saved||saved.id!==id){showToast('เปิดจากเครื่องและเบราว์เซอร์ที่สั่งซื้อ หรือติดต่อร้านพร้อมเลขออเดอร์',true);return}
 busy=true;el('refresh').disabled=true
 try{
 const o=await read(shared?'track':'restore')
 if(!shared){
  el('receipt').hidden=false
  el('claim').hidden=!!o.receiptSent
  if(o.receiptSent){el('receiptNote').textContent='ส่งใบยืนยันไปที่ LINE แล้ว';el('chat').hidden=true}
  else if(!el('receiptNote').textContent)el('receiptNote').textContent='แตะปุ่มแล้วกดส่งข้อความที่เตรียมไว้ในแชท SAIJAI T-Shirt เพื่อรับลิงก์ติดตาม'
 }
 if(!o.verified||!o.complete){location.replace('./');return}
 document.querySelector('main').hidden=false
 const [stage,number]=o.stage||['รอออกแบบ','']
 const steps=['จัดส่งแล้ว','อยู่ระหว่างจัดส่ง','นำจ่าย','จัดส่งสำเร็จ']
 const pos=steps.indexOf(stage)
 el('orderNo').textContent='คำสั่งซื้อ '+id+' · ชำระแล้ว ฿'+o.total.toLocaleString()
 el('stage').textContent=stage
 el('estimate').textContent=pos<0?'กำหนดส่งแบบ '+new Date(o.dates[1]+'T00:00:00').toLocaleDateString('th-TH')+' • เริ่มจัดส่ง '+new Date(o.dates[2]+'T00:00:00').toLocaleDateString('th-TH'):''
 el('delivered').toggleAttribute('hidden',pos!==3)
 if(pos===3)el('estimate').textContent=deliveryLabel(o)
 el('checked').textContent='ตรวจล่าสุด '+new Date().toLocaleTimeString('th-TH')
 el('steps').replaceChildren()
 steps.forEach((s,i)=>{const node=document.createElement('div');node.textContent=i===1?'กำลังจัดส่ง':s;if(i===pos)node.setAttribute('aria-current','step');if(i<=pos)node.className='done';el('steps').append(node)})
 el('shipping').textContent=number?(o.carrier||'เลขพัสดุ'):'รอร้านแจ้งเลขพัสดุ'
 el('shipping').classList.toggle('badge',!!number)
 el('shipping').dataset.carrier=number?o.carrier||'':''
 el('parcel').hidden=!number;el('number').textContent=number
 el('link').hidden=!number||!Object.hasOwn(carriers,o.carrier);el('link').href=carriers[o.carrier]||'#'
 renderHistory(o)
 const sig=JSON.stringify([stage,number,o.carrier])
 if(el('toast').classList.contains('error'))el('toast').hidden=true
 if(previous!==sig){showToast(previous?'อัปเดตใหม่ • '+stage:sessionStorage.removeItem('sjPaid:'+id)||'ชำระเงินสำเร็จ · บันทึกที่อยู่จัดส่งแล้ว');previous=sig}
 if(!o.pushKey||!('PushManager'in window)||!('serviceWorker'in navigator)||!('Notification'in window)){el('notify').hidden=true;el('notice').textContent='ติดตามอัปเดตได้ขณะเปิดหน้านี้'}
 else{el('notify').hidden=false;el('notify').textContent=o.subscribed?'ปิดแจ้งเตือน':'เปิดแจ้งเตือน';el('notify').onclick=async()=>{
 try{
 if(o.subscribed){await read('unsubscribe')}
 else{
 if(await Notification.requestPermission()!=='granted')throw Error()
 await navigator.serviceWorker.register('./parcel-sw.js')
 const reg=await navigator.serviceWorker.ready
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:o.pushKey})
 await read('subscribe',{subscription:JSON.stringify(sub)})
 }
 el('notice').textContent=o.subscribed?'ปิดแจ้งเตือนแล้ว':'เปิดแจ้งเตือนแล้ว';update()
 }catch{el('notice').textContent='ตั้งค่าไม่ได้ กรุณาตรวจสิทธิ์แจ้งเตือนของเบราว์เซอร์'}
 }}
 }catch(e){if(shared&&['403','404'].includes(e.message)){showToast('ลิงก์หมดอายุหรือไม่ถูกต้อง กรุณาติดต่อร้าน',true);return}showToast('โหลดสถานะไม่ได้ กำลังลองใหม่ใน 30 วินาที',true)}finally{busy=false;el('refresh').disabled=false}
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('number').textContent);el('copyText').textContent='คัดลอกแล้ว'}catch{el('copyText').textContent='กดค้างที่เลขเพื่อคัดลอก'}}
el('refresh').onclick=update
setInterval(()=>{if(!document.hidden)update()},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
update()

el('claim').onclick=async()=>{
 el('claim').disabled=true
 try{
  const r=await read('claim')
  if(!r.code){await update();return}
  el('chat').href='https://line.me/R/oaMessage/%40saijaitshirt/?'+encodeURIComponent('รับใบยืนยัน '+id+' '+r.code)
  el('chat').hidden=false
  el('receiptNote').textContent='กดส่งข้อความใน LINE ภายใน 10 นาที รหัสใช้ได้ครั้งเดียว กรุณาอย่าส่งต่อ'
  location.href=el('chat').href
 }catch{el('receiptNote').textContent='ขอรหัสไม่ได้ กรุณาลองใหม่'}
 finally{el('claim').disabled=false}
}
