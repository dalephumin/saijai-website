window.SJParcelLanguage=(()=>{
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

return {localize}
})()
