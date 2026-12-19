const sjScope = '/admin-inbox.html';
function sjRegister() {
  return navigator.serviceWorker.register('/admin-push-sw.js?v=customer-2', {
    scope: sjScope, updateViaCache: 'none'
  });
}
// อัปเดตเฉพาะเครื่องที่ลงทะเบียนไว้แล้ว โดยไม่ขอสิทธิ์หรือสมัครซ้ำ
let sjChecking = false, sjLastCheck = 0;
async function sjRefreshWorker() {
  if (!('serviceWorker' in navigator) || document.hidden || sjChecking || Date.now() - sjLastCheck < 60000) return;
  sjChecking = true;
  try {
    const reg = await navigator.serviceWorker.getRegistration(sjScope);
    if (reg && reg.scope === new URL(sjScope, location.origin).href) {
      await sjRegister();
      sjLastCheck = Date.now();
    }
  } catch (error) {
    console.warn('Inbox worker update failed', error.name);
  } finally {
    sjChecking = false;
  }
}
sjRefreshWorker();
window.addEventListener('pageshow', sjRefreshWorker);
document.addEventListener('visibilitychange', sjRefreshWorker);
const sjOn = document.createElement('button'), sjOff = document.createElement('button');
sjOn.type = sjOff.type = 'button'; sjOn.className = sjOff.className = 'menu-choice'; sjOn.textContent = 'เปิดแจ้งเตือนมือถือ'; sjOff.textContent = 'ปิดแจ้งเตือนมือถือ';
$('headerActions').insertBefore(sjOn, $('logout')); $('headerActions').insertBefore(sjOff, $('logout'));
function sjKey(value) { const raw = atob(value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)); return Uint8Array.from(raw, c => c.charCodeAt(0)); }
function sjActive(reg) { if (reg.active) return Promise.resolve(); const worker = reg.installing || reg.waiting; if (!worker) return Promise.reject(new Error('Service Worker ไม่พร้อม')); return new Promise((resolve, reject) => { const check = () => { if (worker.state === 'activated') resolve(); if (worker.state === 'redundant') reject(new Error('Service Worker ไม่พร้อม')); }; worker.addEventListener('statechange', check); check(); }); }
sjOn.onclick=async()=>{if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){alert('อุปกรณ์นี้ไม่รองรับ Web Push หากใช้ iPhone ให้เพิ่ม Inbox ไปยังหน้าจอโฮมแล้วเปิดจากที่นั่น');return;}sjOn.disabled=true;try{if(await Notification.requestPermission()!=='granted')throw new Error('ไม่ได้รับอนุญาตให้แจ้งเตือน');const key=(await api('/push/key')).public_key;const reg=await sjRegister();await sjActive(reg);const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:sjKey(key)});await api('/push/subscribe',{method:'POST',body:JSON.stringify(sub.toJSON())});alert('เปิดแจ้งเตือนสำหรับอุปกรณ์นี้แล้ว');}catch(err){alert('เปิดแจ้งเตือนไม่สำเร็จ: '+(err.message||'ลองใหม่อีกครั้ง'));}finally{sjOn.disabled=false;}};
sjOff.onclick=async()=>{if(!('serviceWorker' in navigator))return;sjOff.disabled=true;try{const reg=await navigator.serviceWorker.getRegistration('/admin-inbox.html');const scope=new URL('/admin-inbox.html',location.origin).href;const sub=reg&&reg.scope===scope?await reg.pushManager.getSubscription():null;if(!sub){alert('อุปกรณ์นี้ไม่ได้เปิดแจ้งเตือน');return;}await api('/push/subscribe',{method:'DELETE',body:JSON.stringify({endpoint:sub.endpoint})});if(!(await sub.unsubscribe()))throw new Error('ไม่สามารถยกเลิกในเบราว์เซอร์');alert('ปิดแจ้งเตือนสำหรับอุปกรณ์นี้แล้ว');}catch(err){alert('ปิดแจ้งเตือนไม่สำเร็จ: '+(err.message||'ลองใหม่อีกครั้ง'));}finally{sjOff.disabled=false;}};