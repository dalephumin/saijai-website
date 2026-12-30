// Dimensions in inches. Chest and price come from the store catalog.
const kidsLengthInches={S:null,M:null,L:null,XL:null}

// Index = order API color ID. Enable another row only after catalog + API support.
const shirtOptions=[
 {label:'สีดำ',swatch:'#161616',base:'tee0',adult:'1bf',kids:'kids-8c43',row:0},
 {label:'สีขาว',swatch:'#ffffff',base:'tee1',adult:'41fa',kids:'kids-f48e',row:1}
 // Disabled until photos exist: เทา, กรมท่า, ครีม, ฟอกวินเทจ
]
// Existing 1536x1024 turn sheets. Center of back print in the last 256x512 tile.
// For standalone centered 1:2 photos set separate to [blackURL,whiteURL].
const backModels=[
 {sheet:'assets/turn-68be.webp',x:87,y:172,separate:null},
 {sheet:'assets/turn-9cad.webp',x:107,y:191,separate:null}
]
const bases=shirtOptions.map(option=>{
 const image=new Image()
 image.src='assets/'+option.base+'.webp'
 return image
})
const backFrames=new Map()
function backFrame(color,index){
 const key=color+'-'+index
 if(backFrames.has(key))return backFrames.get(key)
 const spec=backModels[index],image=new Image()
 image.crossOrigin='anonymous'
 image.src=spec.separate?.[color]||spec.sheet
 const ready=image.decode().then(()=>{
  if(spec.separate)return image
  const ctx=canvas(256,512)
  ctx.fillStyle='#d3d3d8'
  ctx.fillRect(0,0,256,512)
  ctx.drawImage(image,1152+spec.x,512*shirtOptions[color].row,256,512,0,0,256,512)
  return ctx.canvas
 })
 backFrames.set(key,ready)
 ready.catch(()=>backFrames.delete(key))
 return ready
}
