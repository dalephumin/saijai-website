// No conversation contents or customer identifiers in push payloads.
self.addEventListener('push',event=>event.waitUntil((async()=>{
 const pages=await clients.matchAll({type:'window',includeUncontrolled:true});
 const page=pages.find(p=>new URL(p.url).pathname==='/'&&p.visibilityState==='visible');
 if(page)page.postMessage({type:'sj-reply'});
 if(!page||!page.focused)await self.registration.showNotification('SAIJAI T-Shirt',{
  body:'พี่คะ มีข้อความจากร้านใส่ใจส่งมาหาพี่ค่ะ',icon:'/saijai-192.png',tag:'sj-store-reply',renotify:true
 });
})()));
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil((async()=>{
 const pages=await clients.matchAll({type:'window',includeUncontrolled:true});
 const page=pages.find(p=>new URL(p.url).pathname==='/');
 if(!page)return clients.openWindow('/#live-chat');
 await page.focus();page.postMessage({type:'sj-open-chat'});
 })());
});