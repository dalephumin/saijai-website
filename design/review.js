const el=id=>document.getElementById(id)
const form=document.querySelector('form')
const key=location.hash.slice(1)
window.onhashchange=()=>location.reload()
async function call(action,note=''){
 const body=new FormData()
 body.set('action',action);body.set('note',note);body.set('key',key)
 const res=await fetch('https://saijai-t-shirt-bot-production.up.railway.app/api/design/review',{
  method:'POST',body,headers:{'X-Shop':'saijai'},cache:'no-store'
 })
 if(!res.ok)throw Error((await res.json().catch(()=>({}))).error||'เปิดแบบไม่ได้ กรุณาติดต่อร้าน')
 return res
}
async function load(){
 try{
  const data=await (await call('view')).json()
  el('title').textContent='ตรวจแบบ · '+data.id
  el('version').textContent='ครั้งที่ '+data.version
  el('items').textContent=data.lines.join('\n')
  for(const side of data.back?['front','back']:['front']){
   const img=new Image()
   img.alt=side==='front'?'ด้านหน้า':'ด้านหลัง'
   img.src=URL.createObjectURL(await (await call(side)).blob())
   await img.decode()
   const fig=document.createElement('figure')
   const caption=document.createElement('figcaption')
   caption.textContent=img.alt
   fig.append(img,caption)
   el('images').append(fig)
  }
  if(data.state==='waiting')form.hidden=false
  else el('notice').textContent=data.state==='approved'?'อนุมัติแบบนี้แล้ว':'ขอแก้ไขแล้ว · '+data.note
 }catch(e){el('title').textContent='เปิดแบบไม่สำเร็จ';el('notice').textContent=e.message}
}
form.onsubmit=async e=>{
 e.preventDefault()
 const action=e.submitter?.value
 const note=el('note').value.trim()
 if(!action||form.inert)return
 if(action==='approved'&&(!el('checked').checked||note)){
  el('notice').textContent='หากมีข้อความแก้ไข โปรดเลือกขอแก้ไข หากพร้อมผลิตให้ล้างข้อความและติ๊กยืนยัน'
  return
 }
 if(action==='changes'&&!note){el('note').focus();el('notice').textContent='ระบุสิ่งที่ต้องการแก้ไขก่อนส่ง';return}
 form.inert=true
 try{
  await call(action,note);form.hidden=true
  el('notice').textContent=action==='approved'?'ขอบคุณค่ะ บันทึกการอนุมัติแล้ว':'ส่งคำขอแก้ไขให้ร้านแล้ว'
 }catch(e){el('notice').textContent=e.message}
 finally{form.inert=false}
}
load()
