self.onpush=e=>{
 const {id,stage}=e.data.json()
 if(/^SJ[A-F0-9]{10}$/.test(id))e.waitUntil(self.registration.showNotification('SAIJAI • '+stage,{body:'แตะเพื่อดูสถานะคำสั่งซื้อ '+id,tag:id,data:id}))
}
self.onnotificationclick=e=>{e.notification.close();e.waitUntil(clients.openWindow(new URL('track.html#'+e.notification.data,self.registration.scope).href))}
