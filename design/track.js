const el=id=>document.getElementById(id)
const api='https://saijai-t-shirt-bot-production.up.railway.app/api/design/order'
const id=location.hash.slice(1)
const saved=JSON.parse(localStorage.getItem('sj:'+id)||'null')
const carriers={'SPX Express':'https://spx.co.th/','Flash Express':'https://www.flashexpress.co.th/','ไปรษณีย์ไทย':'https://track.thailandpost.co.th/','J&T Express':'https://www.jtexpress.co.th/','KEX':'https://th.kex-express.com/'}
let previous='',busy=false
const stamp=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})
async function read(action,extra={}){
 const data=new FormData()
 for(const [k,v] of Object.entries({...saved,action,...extra}))data.set(k,v)
 const r=await fetch(api,{method:'POST',headers:{'X-Shop':'saijai'},body:data,signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 return r.json()
}
async function update(){
 if(busy)return
 if(!saved||saved.id!==id){el('toast').textContent='เปิดจากเครื่องและเบราว์เซอร์ที่สั่งซื้อ หรือติดต่อร้านพร้อมเลขออเดอร์';return}
 busy=true;el('refresh').disabled=true
 try{
 const o=await read('restore')
 if(!o.verified||!o.complete){location.replace('./');return}
 document.querySelector('main').hidden=false
 const [stage,number]=o.stage||['รอออกแบบ','']
 const steps=['จัดส่งแล้ว','อยู่ระหว่างจัดส่ง','นำจ่าย','จัดส่งสำเร็จ']
 const pos=steps.indexOf(stage)
 el('orderNo').textContent='คำสั่งซื้อ '+id+' · ชำระแล้ว ฿'+o.total.toLocaleString()
 el('stage').textContent=stage
 el('estimate').textContent=pos<0?'กำหนดส่งแบบ '+new Date(o.dates[1]+'T00:00:00').toLocaleDateString('th-TH')+' • เริ่มจัดส่ง '+new Date(o.dates[2]+'T00:00:00').toLocaleDateString('th-TH'):(o.carrier||'')
 el('checked').textContent='ตรวจล่าสุด '+new Date().toLocaleTimeString('th-TH')
 el('steps').replaceChildren()
 steps.forEach((s,i)=>{const node=document.createElement('div');node.textContent=s;if(i<=pos)node.className='done';el('steps').append(node)})
 el('shipping').textContent=number?(o.carrier||'เลขพัสดุ'):'รอร้านแจ้งเลขพัสดุ'
 el('parcel').hidden=!number;el('number').textContent=number
 el('link').hidden=!Object.hasOwn(carriers,o.carrier);el('link').href=carriers[o.carrier]||'#'
 el('history').replaceChildren()
 for(const h of [...(o.history||[])].reverse()){const p=document.createElement('p');p.textContent=h.stage+' · '+stamp(h.at)+(h.source==='17TRACK'?' · 17TRACK':'');el('history').append(p)}
 const paid=document.createElement('p');paid.textContent='ยืนยันการชำระเงินแล้ว';el('history').append(paid)
 const sig=JSON.stringify([stage,number,o.carrier])
 if(previous!==sig){el('toast').textContent=previous?'อัปเดตใหม่ • '+stage:sessionStorage.removeItem('sjPaid:'+id)||'ชำระเงินสำเร็จ • บันทึกที่อยู่แล้ว';previous=sig}
 if(!o.pushKey||!('PushManager'in window)||!('serviceWorker'in navigator)||!('Notification'in window)){el('notify').hidden=true;el('notice').textContent='ติดตามอัปเดตได้ขณะเปิดหน้านี้'}
 else{el('notify').textContent=o.subscribed?'ปิดแจ้งเตือน':'เปิดแจ้งเตือน';el('notify').onclick=async()=>{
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
 }catch{el('toast').textContent='โหลดสถานะไม่ได้ กำลังลองใหม่ใน 30 วินาที'}finally{busy=false;el('refresh').disabled=false}
}
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('number').textContent);el('copy').textContent='คัดลอกแล้ว'}catch{el('copy').textContent='กดค้างที่เลขเพื่อคัดลอก'}}
el('refresh').onclick=update
setInterval(()=>{if(!document.hidden)update()},30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
update()
