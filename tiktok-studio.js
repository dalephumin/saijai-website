'use strict';
const params = new URLSearchParams(location.hash.slice(1));
history.replaceState(null, '', '/tiktok-studio.html');
const el = id => document.getElementById(id);
const api = 'https://saijai-t-shirt-bot-production.up.railway.app/api/inbox/tiktok-sandbox/';
const token = localStorage.getItem('sj_inbox_token') || sessionStorage.getItem('sj_inbox_token');
let clip, connected = false, delivery, timer;
const messages = {
  unauthorized:'โปรดกลับไปเข้าสู่ระบบที่ Social Studio แล้วเปิดหน้านี้อีกครั้ง',
  owner_required:'เฉพาะเจ้าของร้านที่เข้าสู่ระบบแล้วเท่านั้น',
  invalid_state:'คำขอหมดอายุหรือเปิดจากคนละแท็บ กรุณาเชื่อมใหม่',
  cancelled:'ยกเลิกการเชื่อม TikTok แล้ว',
  scope_missing:'ยังไม่ได้รับสิทธิ์ video.upload',
  wrong_file:'กรุณาเลือกไฟล์ Saijai-Pet.mp4 ต้นฉบับของร้าน',
  account_changed:'บัญชีที่เลือกไม่ตรงกับบัญชีทดสอบเดิม',
  oauth_failed:'TikTok ไม่อนุมัติการเชื่อมต่อ กรุณาตรวจ Sandbox',
  check_delivery:'ยังยืนยันผลไม่ได้ ตรวจสถานะก่อน ห้ามส่งซ้ำ',
  already_started:'มีรายการส่งแล้ว ระบบป้องกันการส่งซ้ำ',
  reconnect:'กรุณาเชื่อม TikTok อีกครั้งเพื่อตรวจสถานะ'
};
function show(text, error=false) {
  el('status').textContent = text;
  el('status').dataset.error = error;
  el('status').dataset.done = delivery === 'inbox';
}
function failure(error) {
  show(messages[error.message] || 'ติดต่อระบบไม่ได้ กรุณาตรวจสถานะอีกครั้ง',true);
  el('check').hidden = false;
}
async function call(action, payload={}) {
  if (!token || window.top !== window.self) throw Error('unauthorized');
  const file = action === 'upload';
  const response = await fetch(api+action,{
    method:'POST', cache:'no-store', redirect:'error',
    headers:{Authorization:'Bearer '+token, 'Content-Type':file?'video/mp4':'application/json'},
    body:file ? payload : JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
function render() {
  const pending = ['sending','processing'].includes(delivery);
  const ready = delivery === 'ready';
  el('account').textContent = connected ? 'เชื่อม TikTok Sandbox แล้ว' :
    (ready || pending) ? 'ยังไม่ได้เชื่อม TikTok' : 'จบการทดสอบแล้ว';
  el('account').classList.toggle('ok',connected);
  el('login').disabled = connected || !(ready || pending);
  el('login').textContent = connected ? 'เชื่อมแล้ว ✓' : 'เชื่อม TikTok';
  el('choose').disabled = !(connected && ready);
  el('upload').disabled = !(connected && ready && clip);
  el('check').hidden = true;
  if (ready) show(!connected ? 'เริ่มจากเชื่อมบัญชีร้าน' : clip ? 'พร้อมส่งร่างหนึ่งครั้ง' : 'เลือก Saijai-Pet.mp4 เพื่อตรวจคลิป');
  else if (pending) show(connected ? 'รอ TikTok ยืนยันการส่งร่าง…' : messages.reconnect);
  else if (delivery === 'inbox') show('✓ ส่งถึง TikTok Inbox แล้ว · Draft delivered');
  else if (delivery === 'failed') show('TikTok แจ้งว่าดำเนินการไม่สำเร็จ ระบบจะไม่ส่งซ้ำ',true);
  else if (delivery === 'published') show('TikTok แจ้งสถานะเผยแพร่แล้ว โปรดตรวจสอบบัญชี',true);
  else show(messages.check_delivery,true);
}
async function refresh(left=40) {
  clearTimeout(timer);
  try {
    const result = await call('status');
    connected = result.connected;
    delivery = result.delivery;
    render();
    if (connected && ['sending','processing'].includes(delivery)) {
      if (!left) { el('check').hidden = false; return; }
      timer = setTimeout(async () => {
        try {
          const response = await call('poll');
          delivery = response.delivery;
          if (delivery !== 'processing') connected = false;
          render();
          if (delivery === 'processing') await refresh(left-1);
        } catch (error) { failure(error); }
      },4000);
    }
  } catch (error) { failure(error); }
}
el('check').onclick = () => refresh();
el('login').onclick = async () => {
  el('login').disabled = true;
  try {
    const {url,state} = await call('login');
    const target = new URL(url);
    if (target.origin !== 'https://www.tiktok.com' || target.pathname !== '/v2/auth/authorize/' ||
        target.searchParams.get('state') !== state || target.searchParams.get('scope') !== 'video.upload') throw Error('invalid_state');
    sessionStorage.setItem('sjtk_state',state);
    location.assign(target.href);
  } catch (error) { failure(error); }
};
el('choose').onclick = () => el('file').click();
el('file').onchange = async () => {
  const file = el('file').files[0];
  if (!file) return;
  clip = null;
  el('upload').disabled = el('choose').disabled = true;
  const video = el('player');
  video.hidden = true;
  if (video.src) URL.revokeObjectURL(video.src);
  el('duration').textContent = 'MP4';
  el('fileName').textContent = 'เลือกคลิปของร้าน';
  try {
    if (file.size !== 13281572) throw Error('wrong_file');
    const hash = await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
    const hex = Array.from(new Uint8Array(hash), b=>b.toString(16).padStart(2,'0')).join('');
    if (hex !== 'e541baa7b6594f37e1d7fc7c9eefa6a744cd3bc1e3024de1c168a57dd6e68695') throw Error('wrong_file');
    video.onloadedmetadata = () => { el('duration').textContent = video.duration.toFixed(1)+' วินาที'; };
    video.src = URL.createObjectURL(file);
    video.hidden = false;
    clip = file;
    el('fileName').textContent = 'Saijai-Pet.mp4 ✓';
    render();
  } catch (error) { show(messages.wrong_file,true); }
  finally { el('choose').disabled = false; el('file').value = ''; }
};
el('upload').onclick = async () => {
  if (!clip || delivery !== 'ready' || !connected) return;
  delivery = 'sending';
  render();
  show('กำลังส่งคลิปเข้า TikTok Inbox…');
  try { await call('upload',clip); await refresh(); }
  catch (error) { failure(error); }
};
el('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(el('caption').textContent); el('copy').textContent = 'คัดลอกแล้ว ✓'; }
  catch { el('copy').textContent = 'เลือกข้อความเพื่อคัดลอก'; }
};
(async () => {
  if (params.has('state')) {
    const state = sessionStorage.getItem('sjtk_state');
    sessionStorage.removeItem('sjtk_state');
    try {
      if (!state || state !== params.get('state')) throw Error('invalid_state');
      if (!params.get('code')) throw Error('cancelled');
      await call('exchange',{state,code:params.get('code')});
    } catch (error) { await refresh(); failure(error); return; }
    finally { params.delete('code'); params.delete('state'); }
  }
  await refresh();
})();
