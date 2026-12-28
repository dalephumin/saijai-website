(()=>{
'use strict';
const names=[
 'สวัสดี','สอบถามราคา','รอนานไหม','คิดถึงจัง',
 'บ๊ายบาย','น่ารักจัง','โอเคค่ะ','ปังมากก',
 'ขอบคุณค่ะ','ยินดีมากค่ะ','รับทราบค่ะ','รอสักครู่นะ',
 'ส่งของแล้วค่ะ','พร้อมส่งค่ะ','ฝันดีนะคะ','สู้ๆ นะคะ'
];
// Split on spaces to keep flags, skin tones and joined emoji intact.
const groups=[
 ['ใบหน้า','😊 😂 😍 🥰 😅 😉 😎 😭 😮 🤔 😀 😃 😄 😁 😆 🤣 🥹 🙂 🙃 🫠 😇 😘 😗 😙 😚 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🫢 🫣 🤫 🫡 🤐 🤨 😐 😑 😶 🫥 😏 😒 🙄 😬 😮‍💨 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤧 🥵 🥶 🥳 🤩 😵‍💫 🤯 🤠 🥸 🤓 🧐 😕 🫤 😟 🙁 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👻 🤖 🤡 💩 😺 😸 😹 😻 😼 😽 🙀 😿 😾'],
 ['ท่าทาง','🙏 👍 👏 👋 💪 🤝 🫶 👌 ✌️ 🤞 🤟 🤘 🤙 🫰 🤌 🤏 🖐️ ✋ 🤚 🫳 🫴 🫱 🫲 👉 👈 👆 👇 ☝️ 🫵 👎 ✊ 👊 🤛 🤜 🙌 👐 🤲 ✍️ 💅 🤳 💃 🕺 🙋‍♀️ 🙋‍♂️ 🙇‍♀️ 🙇‍♂️ 🤷‍♀️ 🤷‍♂️ 🙆‍♀️ 🙆‍♂️ 🙅‍♀️ 🙅‍♂️ 🤦‍♀️ 🤦‍♂️ 👀 👁️ 👂 👄 🫂 👫 🧑‍🤝‍🧑 👩‍❤️‍👨 👨‍👩‍👧‍👦 👋🏻 👍🏻 🙏🏻 🫶🏻 👍🏽 🙏🏽 👍🏿 🙏🏿'],
 ['หัวใจและฉลอง','❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 🩷 🩵 🩶 💖 💗 💓 💕 💞 💘 💝 💟 ❣️ ❤️‍🔥 ❤️‍🩹 💔 💌 💋 💐 🌹 🌷 🌸 🌻 🌼 🌺 🪷 🍀 🎉 🎊 🎈 🎁 🎀 🧸 🪅 🎂 🥇 🏆 ✨ 🌟 ⭐ 💫 ⚡ 🔥 💥 💯 👑 💎 🌈 🎵 🎶 🎤 🎧'],
 ['เสื้อและออเดอร์','👕 👚 👔 🧥 👖 🩳 👗 👘 🥼 🧢 👒 👟 🧦 👞 👠 🎒 👜 🛍️ 🛒 🧵 🪡 🧶 ✂️ 📏 📐 🎨 🖌️ 🖍️ 📷 📸 🖼️ 🖨️ 📱 💻 📞 ☎️ 💬 💭 📩 📧 📬 📦 🚚 🛵 🚗 🚛 ✈️ 🚢 🏠 🏪 🏭 📍 🗺️ 📅 🗓️ 🕐 ⏰ ⏳ ⌛ 💰 💵 💸 💳 🧾 🏷️ 📝 📋 📌 📎 📁 📄 🔍 🔔 📣 🔑 🔒 🇹🇭'],
 ['สัตว์และธรรมชาติ','🐶 🐱 🐾 🐕 🐩 🦮 🐈 🐈‍⬛ 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐣 🐥 🐦 🐧 🐔 🦆 🦉 🦄 🐴 🐝 🦋 🐌 🐢 🦖 🐳 🐬 🐟 🐡 🦀 🐙 🦐 🐘 🦒 🦔 🦦 🌱 🌿 🍃 🌵 🌴 🌲 🍁 🌞 ☀️ 🌤️ ☁️ 🌧️ ☔ ❄️ 🌙 🌎 🌊 🏝️ ⛰️'],
 ['อาหารและกิจกรรม','🍎 🍊 🍋 🍉 🍇 🍓 🍒 🍑 🥭 🍍 🍌 🥑 🍅 🌽 🥐 🍞 🧀 🍳 🍔 🍟 🍕 🌭 🥪 🍗 🍚 🍜 🍲 🍱 🍣 🍤 🥟 🍡 🍧 🍨 🍦 🍩 🍪 🍫 🍬 🍭 🍰 🧁 🥛 ☕ 🍵 🧋 🥤 🥥 ⚽ 🏀 🏈 ⚾ 🎾 🏐 🏸 🏓 🏊 🚴 🏃‍♀️ 🏃‍♂️ 🎮 🎯 🎸 🎹 🎬 🎥 🚀'],
 ['สัญลักษณ์','✅ ☑️ ✔️ ❌ ❎ ❗ ❓ ⁉️ ‼️ ⭕ 🚫 ⚠️ 💡 🆗 🆕 🆒 🆓 🆙 🔝 🔜 🔙 🔄 ➕ ➖ ✖️ ➗ ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↘️ ↙️ ↖️ ▶️ ⏸️ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ 🟫 🔶 🔷 🔸 🔹 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟']
];
const pack=names.map(t=>'[น้องใส่ใจ] '+t),line=[...Array.from({length:5},(_,i)=>'446/'+(1988+i)),...Array.from({length:5},(_,i)=>'789/'+(10855+i))];
const make=t=>document.createElement(t);
function art(id,small=false){
 const i=pack.indexOf(id),s=make('span'),p=make('img');
 s.style.cssText='display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;color:#0b2037;font:bold '+(small?11:17)+'px/1.5 system-ui;white-space:normal;text-align:center';
 p.width=small?57:128;p.style.cssText='height:auto;max-width:100%;object-fit:contain;aspect-ratio:1;border:0;display:block;margin:0';
 s.append(p);
 if(i>=0){
 p.alt=id;p.width=small?112:180;p.style.aspectRatio='auto';
 p.onerror=()=>{p.remove();s.append(id)};
 p.src='/stickers/nong-3d/'+String(i+1).padStart(2,'0')+'.png';
 }else{
 const n=id.split('/')[1];p.alt='LINE '+n;p.referrerPolicy='no-referrer';
 p.onerror=()=>{p.remove();s.append('สติกเกอร์ LINE '+id)};
 p.src='https://stickershop.line-scdn.net/stickershop/v1/sticker/'+n+'/android/sticker.png';
 if(small)s.append('#'+n)
 }
 return s
}
function render(box,body,oa=false){
 const id=oa&&/^\[LINE\] \d{1,12}\/\d{1,12}$/.test(body)?body.slice(7):pack.includes(body)?body:null;
 if(!id)return false;
 for(const k of ['background','border','box-shadow','padding','color'])box.style.setProperty(k,({background:'transparent',color:'#0b2037',padding:'0'})[k]||'none','important');
 box.append(art(id));return true
}
function picker(host,send,oa=false,insert){
 const key='sj-packs-'+(oa?'oa':'web'),list=oa?line:pack;
 const panel=make('div');panel.style.cssText='grid-column:1/-1;min-width:0;max-height:min(38dvh,330px);overflow:auto;overscroll-behavior:contain;background:white;border-radius:10px;color:#0b2037';
 const tabs=make('div'),grid=make('div');
 tabs.style.cssText='display:flex;position:sticky;top:0;z-index:1;background:white;gap:3px;padding:4px 2px';
 grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:4px;padding:3px';
 panel.append(tabs,grid);host.prepend(panel);
 let fav=[],recent=[];
 try{[fav,recent]=JSON.parse(localStorage.getItem(key)||'[[],[]]').map(a=>a.filter(x=>list.includes(x)))}catch{}
 function save(){try{localStorage.setItem(key,JSON.stringify([fav,recent]))}catch{}}
 function btn(label,fn){
 const b=make('button');b.type='button';b.append(label);b.onclick=fn;
 b.style.cssText='display:flex;align-items:center;justify-content:center;width:auto;height:auto;min-width:0;padding:5px;flex:1;font:600 12px system-ui;border:0;border-radius:8px;background:#f3f6fa;color:#0b2037;cursor:pointer';return b
 }
 function draw(n){
 grid.replaceChildren();panel.scrollTop=0;
 grid.style.gridTemplateColumns=n===3?'repeat(auto-fill,minmax(38px,1fr))':'repeat(auto-fill,minmax(90px,1fr))';
 Array.from(tabs.children).forEach((t,i)=>{t.style.background=i===n?'#0b2037':'#f3f6fa';t.style.color=i===n?'white':'#0b2037'});
 if(n===3){
  for(const [title,symbols] of groups){
   const h=make('strong');h.textContent=title;
   h.style.cssText='grid-column:1/-1;font:600 13px system-ui;padding:8px 4px 2px;text-align:left;color:#52677d';
   grid.append(h);
   for(const symbol of symbols.split(' ')){
    const button=btn(symbol,()=>insert(symbol));
    button.style.cssText+=';font-size:23px;height:42px;background:white;padding:0;width:100%';
    grid.append(button);
   }
  }
  return;
 }
 for(const id of [list,recent,fav][n]){
 const cell=make('div');cell.style.cssText='display:flex;flex-direction:column';
 const star=btn(fav.includes(id)?'★':'☆',()=>{fav=fav.includes(id)?fav.filter(x=>x!==id):[id,...fav];save();draw(n)});
 star.setAttribute('aria-label','รายการโปรด '+id);star.style.color='#c60921';
 cell.append(btn(art(id,true),()=>{recent=[id,...recent.filter(x=>x!==id)].slice(0,16);save();send(oa?'[LINE] '+id:id)}),star);grid.append(cell)
 }
 if(!grid.children.length){const note=make('small');note.textContent='ยังไม่มีรายการ';grid.append(note)}
 }
 const labels=[oa?'LINE OA':'น้องใส่ใจ','ล่าสุด','โปรด'];
 if(!oa&&insert)labels.push('😊');
 labels.forEach((t,i)=>{
  const b=btn(t,()=>draw(i));b.style.cssText+=';white-space:nowrap;padding:4px 2px;min-height:35px;flex:auto';
  if(i===3){b.setAttribute('aria-label','อิโมจิ');b.style.fontSize='19px'}
  tabs.append(b);
 });
 draw(0);return panel
}
window.SJStickers={picker,render};
})();